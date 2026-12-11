from __future__ import annotations

import io
import json
import os
import re
import secrets
import threading
import uuid
import zipfile
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import urlparse

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field

from .config import ROOT, world
from .pipeline import run_batch
from .storage import digest, now, write_json


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


class JobRequest(BaseModel):
    photo_ids: list[str] = Field(min_length=1, max_length=10)


def create_app(config: dict, output: Path) -> FastAPI:
    output = output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    jobs = output / ".jobs"
    uploads = output / ".uploads"
    jobs.mkdir(exist_ok=True)
    uploads.mkdir(exist_ok=True)
    pool = ThreadPoolExecutor(max_workers=1)
    guard = threading.Lock()

    @asynccontextmanager
    async def lifespan(app):
        if config["mode"] == "demo" and config.get("demo_narration", {}).get("provider") == "neural":
            from .neural_demo_audio import upgrade_demo_books

            upgrade_demo_books(output, config)
        for file in jobs.glob("*.json"):
            job = read_json(file)
            if job["status"] in {"queued", "running"}:
                job.update(status="interrupted", error="Server restarted; start the same photos to resume.")
                write_json(file, job)
        yield
        pool.shutdown(wait=True, cancel_futures=True)

    app = FastAPI(title="Firefly Garden", version="0.1.0", lifespan=lifespan)

    def authorize(request: Request):
        origin = request.headers.get("origin")
        if origin:
            local = urlparse(origin).hostname in {"localhost", "127.0.0.1"} and request.url.hostname in {
                "localhost",
                "127.0.0.1",
            }
            if urlparse(origin).netloc != request.headers.get("host", "") and not local:
                raise HTTPException(403, "Cross-origin mutations are not allowed")
        token = os.getenv("FIREFLY_ADMIN_TOKEN", "")
        if token and not secrets.compare_digest(request.headers.get("x-admin-token", ""), token):
            raise HTTPException(401, "Adult access token required")

    def photos():
        manifest = ROOT / "data/photos/manifest.json"
        rows = read_json(manifest)["images"] if manifest.exists() else []
        result = [
            {**r, "path": ROOT / "data/photos" / r["file"], "url": f"/api/photos/{r['id']}/image"}
            for r in rows
        ]
        for file in uploads.glob("*.json"):
            row = read_json(file)
            result.append(
                {**row, "path": uploads / (row["id"] + ".jpg"), "url": f"/api/photos/{row['id']}/image"}
            )
        return result

    def books():
        found = {}
        for prefix, root in [
            ("", output),
            ("sample-", ROOT / "samples/demo"),
            ("sample-", ROOT / "samples/live"),
        ]:
            for file in root.glob("*/result.json"):
                try:
                    result = read_json(file)
                    if result["status"] == "complete":
                        found[prefix + result["id"]] = (file.parent, result)
                except (KeyError, ValueError):
                    continue
        return found

    def book_path(ident: str):
        if not re.fullmatch(r"[a-zA-Z0-9_-]{1,120}", ident) or ident not in books():
            raise HTTPException(404, "Unknown book")
        return books()[ident]

    @app.get("/api/health")
    def health():
        return {
            "ok": True,
            "mode": config["mode"],
            "openai_configured": bool(os.getenv("OPENAI_API_KEY")),
            "admin_token_required": bool(os.getenv("FIREFLY_ADMIN_TOKEN")),
        }

    @app.get("/api/world")
    def get_world():
        return world()

    @app.get("/api/photos")
    def list_photos():
        return [{k: v for k, v in r.items() if k != "path"} for r in photos()]

    @app.get("/api/demo/readiness")
    def demo_readiness():
        from .demo_readiness import prepared_book_ready

        ready = []
        if config["mode"] == "demo":
            for ident, (folder, result) in books().items():
                if prepared_book_ready(folder, result):
                    ready.append((ident, result))
        rows = []
        for photo in photos():
            checksum = digest(photo["path"].read_bytes()) if photo["path"].is_file() else None
            match = next(
                (ident for ident, book in ready if checksum and book.get("input_sha256") == checksum), None
            )
            rows.append(
                {
                    "photo_id": photo["id"],
                    "main_id": photo.get("main_id"),
                    "status": "ready" if match else "unavailable",
                    "book_id": match,
                    "reason": None if match else "prepared_demo_unavailable",
                }
            )
        return {"mode": config["mode"], "photos": rows, "source": "prepared_authored_demo"}

    @app.get("/api/photos/{ident}/image")
    def photo_file(ident: str):
        row = next((r for r in photos() if r["id"] == ident), None)
        if row is None:
            raise HTTPException(404, "Unknown photo")
        return FileResponse(row["path"])

    @app.get("/api/library")
    def library():
        result, seen = [], set()
        for ident, (folder, book) in sorted(
            books().items(), key=lambda x: x[1][1]["finished_at"], reverse=True
        ):
            signature = (book["input_sha256"], book["mode"])
            if signature in seen:
                continue
            seen.add(signature)
            result.append(
                {
                    "id": ident,
                    "main_id": book["main_id"],
                    "mode": book["mode"],
                    "title": read_json(folder / "stories/vi.json")["title"],
                    "created_at": book["finished_at"],
                    "image": f"/api/books/{ident}/files/character.png",
                    "species": book["scan"]["species"],
                    "color": book["scan"]["color"],
                }
            )
        return result

    @app.get("/api/books/{ident}")
    def get_book(ident: str):
        folder, result = book_path(ident)
        companion = result.get("companion_audio_file", "audio-manifest-character.json")
        return {
            "id": ident,
            "result": result,
            "stories": {k: read_json(folder / v) for k, v in result["story_files"].items()},
            "audio": read_json(folder / "audio-manifest.json"),
            "character_audio": read_json(folder / companion)
            if companion and (folder / companion).exists()
            else None,
            "quality": {p.parent.name: read_json(p) for p in (folder / "quality").glob("*/result.json")},
            "back_translations": {p.stem: read_json(p) for p in (folder / "back-translation").glob("*.json")},
            "files_url": f"/api/books/{ident}/files/",
        }

    @app.get("/api/books/{ident}/files/{name:path}")
    def artifact(ident: str, name: str):
        folder, _ = book_path(ident)
        file = (folder / name).resolve()
        allowed = {".png", ".jpg", ".webp", ".gif", ".wav", ".mp3", ".json", ".jsonl", ".txt", ".html"}
        if (
            not file.is_relative_to(folder.resolve())
            or not file.is_file()
            or any(p.startswith(".") for p in Path(name).parts)
            or file.suffix not in allowed
        ):
            raise HTTPException(404, "Unknown artifact")
        return FileResponse(file)

    @app.get("/api/books/{ident}/download")
    def download(ident: str):
        folder, _ = book_path(ident)
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
            for file in folder.rglob("*"):
                if file.is_file() and not any(p.startswith(".") for p in file.relative_to(folder).parts):
                    archive.write(file, str(file.relative_to(folder)))
        buffer.seek(0)
        return StreamingResponse(
            buffer,
            media_type="application/zip",
            headers={"Content-Disposition": f'attachment; filename="{ident}.zip"'},
        )

    @app.post("/api/uploads")
    async def upload(request: Request, file: UploadFile = File(...)):
        authorize(request)
        raw = await file.read(10 * 1024 * 1024 + 1)
        if len(raw) > 10 * 1024 * 1024:
            raise HTTPException(413, "Photo limit is 10 MB")
        try:
            with Image.open(io.BytesIO(raw)) as src:
                if src.width * src.height > 24_000_000:
                    raise HTTPException(413, "Photo limit is 24 megapixels")
                image = ImageOps.exif_transpose(src).convert("RGB")
                image.thumbnail((1600, 1600))
                ident = "upload-" + digest(raw)[:16]
                image.save(uploads / (ident + ".jpg"), "JPEG", quality=92)
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
            raise HTTPException(400, "Upload a readable JPEG, PNG or WebP image") from None
        row = {
            "id": ident,
            "file": ident + ".jpg",
            "source": "User upload",
            "species": None,
            "color": None,
            "created_at": now(),
        }
        write_json(uploads / (ident + ".json"), row)
        return {**row, "url": f"/api/photos/{ident}/image"}

    @app.post("/api/jobs", status_code=202)
    def create_job(payload: JobRequest, request: Request):
        authorize(request)
        if config["mode"] == "live":
            from .preflight import preflight

            errors = preflight(config)["errors"]
            if errors:
                raise HTTPException(503, "; ".join(errors))
        by_id = {r["id"]: r for r in photos()}
        ids = list(dict.fromkeys(payload.photo_ids))
        if any(i not in by_id for i in ids):
            raise HTTPException(400, "Unknown photo ID")
        with guard:
            for file in jobs.glob("*.json"):
                existing = read_json(file)
                if existing["status"] in {"queued", "running"} and existing["photo_ids"] == ids:
                    return existing
            ident = uuid.uuid4().hex[:16]
            job = {
                "id": ident,
                "status": "queued",
                "mode": config["mode"],
                "photo_ids": ids,
                "photos": [],
                "created_at": now(),
            }
            write_json(jobs / (ident + ".json"), job)

        def execute():
            job["status"] = "running"
            write_json(jobs / (ident + ".json"), job)

            def notify(state):
                job["photos"] = [r for r in job["photos"] if r.get("id") != state["id"]] + [state]
                write_json(jobs / (ident + ".json"), job)

            try:
                summary = run_batch([by_id[i]["path"] for i in ids], output, config, notify=notify)
                job.update(
                    status="complete" if summary["completed"] else "failed",
                    summary=summary,
                    finished_at=now(),
                )
            except Exception as exc:
                job.update(status="failed", error=type(exc).__name__, finished_at=now())
            write_json(jobs / (ident + ".json"), job)

        pool.submit(execute)
        return dict(job)

    @app.get("/api/jobs/{ident}")
    def job_status(ident: str):
        if not re.fullmatch(r"[0-9a-f]{16}", ident) or not (jobs / (ident + ".json")).exists():
            raise HTTPException(404, "Unknown job")
        return read_json(jobs / (ident + ".json"))

    @app.get("/api/settings")
    def settings():
        return {
            "mode": config["mode"],
            "text_model": config["text"]["model"],
            "image_model": config["image"]["model"],
            "voice_model": config["voice"]["model"],
            "budget_limit_usd": config["max_cost_usd"],
            "audio_languages": config["audio_languages"],
            "bonuses": config["bonuses"],
            "alignment": config["alignment"],
            "note": "Configuration is not evidence of a successful live run.",
        }

    dist = ROOT / "frontend/dist"
    if dist.exists():
        app.mount("/", StaticFiles(directory=dist, html=True), name="frontend")
    else:

        @app.get("/")
        def root():
            return {"message": "Build frontend with npm ci and npm run build in frontend/."}

    return app
