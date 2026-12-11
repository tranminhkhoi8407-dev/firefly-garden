"""Read-only readiness for opening authored demo books, never generation.

This deliberately does not relax the pipeline's narration signature guard.
An existing recording can be played without claiming a new AI run succeeded.
"""

from __future__ import annotations

import json
from pathlib import Path

from .storage import digest

LOCALES = {"en", "vi", "fr-FR", "es-ES"}


def prepared_book_ready(folder: Path, result: dict) -> bool:
    def artifact(name):
        path = (folder / name).resolve()
        if (
            not path.is_relative_to(folder.resolve())
            or any(p.startswith(".") for p in Path(name).parts)
            or not path.is_file()
            or not path.stat().st_size
        ):
            raise ValueError("Missing demo artifact")
        return path

    def read(name):
        return json.loads(artifact(name).read_text(encoding="utf-8"))

    try:
        if result.get("status") != "complete" or result.get("mode") != "demo":
            return False
        artifact(result["character_file"])
        required = set()
        for lang in LOCALES:
            story = read(result["story_files"][lang])
            if (
                story["main_id"] != result["main_id"]
                or not story["pages"]
                or [p["number"] for p in story["pages"]] != list(range(1, len(story["pages"]) + 1))
            ):
                return False
            required.update((lang, p["number"]) for p in story["pages"])
        manifests = [read("audio-manifest.json")]
        if (folder / "audio-manifest-character.json").exists():
            manifests.append(read("audio-manifest-character.json"))
        for manifest in manifests:
            if {(p["language"], p["page"]) for p in manifest["pages"]} != required:
                return False
            for page in manifest["pages"]:
                if not page.get("valid") or page["duration"] <= 0:
                    return False
                artifact(page["file"])
        if (folder / "audio-provenance.json").exists():
            provenance = read("audio-provenance.json")
            if digest(manifests[0]) != provenance["manifest_sha256"]:
                return False
            if not {p["file"] for m in manifests for p in m["pages"]}.issubset(provenance["files"]):
                return False
            for name, checksum in provenance["files"].items():
                if digest(artifact(name).read_bytes()) != checksum:
                    return False
            for name, checksum in provenance.get("json_files", {}).items():
                if digest(read(name)) != checksum:
                    return False
        return True
    except (OSError, ValueError, KeyError, TypeError):
        return False
