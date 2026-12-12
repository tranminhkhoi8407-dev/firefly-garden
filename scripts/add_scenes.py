"""Add 2.5D scene illustrations (main friend + supporting friend acting out each page) to finished books.

The story, translations, portrait and narration are kept exactly as they are: this only creates the
supporting friend's portrait (or reuses one already made for the same world character) and one checked
scene per page, the same way the web profile does during a run. A scene that fails its identity/action
check after the bounded repair is left out, and that page keeps the portrait stage.

    python scripts/add_scenes.py outputs/live/cat-orange-9faf561ee4-live --dry-run
    python scripts/add_scenes.py outputs/live/*-live --reuse-cast samples/live/photo-faithful-2_5d

Paid: up to (1 + max_scene_repairs) images per page plus one supporting portrait per new character.
Requires `python -m firefly paid on`; the shared ledger ceiling still applies (FIREFLY_MAX_COST_USD).
"""

from __future__ import annotations

import argparse
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from firefly.config import ROOT, budget_path, character, load_config  # noqa: E402
from firefly.models import Story  # noqa: E402
from firefly.providers import ImageProvider, ProviderError, TextProvider  # noqa: E402
from firefly.render import render_viewer  # noqa: E402
from firefly.scenes import create_scene, friend_art, scene_plan, supporting_portrait  # noqa: E402
from firefly.storage import Budget, EventLog, digest, write_json  # noqa: E402

CAST_FILES = ["character.png", "character-meta.json", "character-check.json", "character.prompt.txt"]


def passed(check_file: Path) -> bool:
    try:
        review = json.loads(check_file.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return False
    return all(value for name, value in review.items() if name != "notes")


def add_scenes(folder: Path, config: dict, reuse: list[Path], dry_run: bool) -> dict:
    result = json.loads((folder / "result.json").read_text(encoding="utf-8"))
    stories = {lang: Story.model_validate_json((folder / rel).read_text(encoding="utf-8"))
               for lang, rel in result["story_files"].items()}
    story = stories["en"]
    data = json.loads((folder / result.get("world_file", "world.used.json")).read_text(encoding="utf-8"))
    main = character(result["main_id"], data)
    support = character(result["supporting_id"], data)
    supporting_file = f"cast/{support['id']}/character.png"
    cast_dir = folder / "cast" / support["id"]
    todo = [p.number for p in story.pages
            if not passed(folder / f"illustrations/page-{p.number}.check.json")]
    needs_cast = not (cast_dir / "character.png").exists()
    donor = next((d for d in reuse if (d / "cast" / support["id"] / "character.png").exists()), None)
    art = friend_art(support["id"])
    source = "exists" if not needs_cast else (
        f"reuse {donor.name}" if donor else ("3D garden-friend art" if art else "generate"))
    plan = {"book": folder.name, "supporting": support["id"], "scenes_to_make": todo,
            "supporting_portrait": source}
    if dry_run:
        repairs = config.get("max_scene_repairs", 1)
        price = config["image"].get("usd_per_image", 0)
        images = len(todo) * (1 + repairs) + (2 if source == "generate" else 0)
        plan["max_images"] = images
        plan["max_image_cost_usd"] = round(images * price, 2)
        return plan

    log = EventLog(folder / "events.jsonl", folder.name)
    budget = Budget(budget_path(config, folder.parent), config["max_cost_usd"])
    text = TextProvider(config, log, budget)
    images = ImageProvider(config, log, budget)
    provenance = {}
    if needs_cast:
        if donor and not art:
            # Same world character, same art direction: reuse the checked portrait instead of paying again.
            cast_dir.mkdir(parents=True, exist_ok=True)
            for name in CAST_FILES:
                if (donor / "cast" / support["id"] / name).exists():
                    shutil.copy2(donor / "cast" / support["id"] / name, cast_dir / name)
            provenance["supporting_portrait"] = {"reused_from": donor.name,
                                                 "sha256": digest((cast_dir / "character.png").read_bytes())}
        else:
            supporting_portrait(support, images, text, config, folder.parent / ".cache/cast", folder)
            provenance["supporting_portrait"] = {"source": "3D garden-friend art" if art else "generated"}
    write_json(folder / "scene-plan.json", scene_plan(story, data))
    failures = {}
    for page in story.pages:
        if page.number not in todo:
            continue
        dest = folder / f"illustrations/page-{page.number}.png"
        try:
            create_scene(page, story, main, support, data, images, text, config, folder, supporting_file)
        except (ValueError, ProviderError) as exc:
            if isinstance(exc, ProviderError) and "paused" in str(exc).lower():
                raise
            failures[f"illustration_{page.number}"] = str(exc)
            # The failed candidate stays in illustrations/attempts/; the page keeps the portrait stage.
            for path in [dest, dest.with_suffix(".check.json"), dest.with_suffix(".check-context.txt")]:
                path.unlink(missing_ok=True)
        print(f"    page {page.number}: {'failed' if f'illustration_{page.number}' in failures else 'ok'}",
              flush=True)
    illustrations = {str(p.number): f"illustrations/page-{p.number}.png" for p in story.pages
                     if passed(folder / f"illustrations/page-{p.number}.check.json")}
    bonus_failures = {k: v for k, v in (result.get("bonus_failures") or {}).items()
                      if not k.startswith("illustration_")}
    bonus_failures.update(failures)
    result = {**result, "illustrations": illustrations, "supporting_character_file": supporting_file,
              "scene_plan_file": "scene-plan.json", "bonus_failures": bonus_failures}
    write_json(folder / "result.json", result)
    write_json(folder / "scenes-added.json", {
        "added_at": datetime.now(timezone.utc).isoformat(),
        "pages_with_scenes": sorted(int(k) for k in illustrations),
        "failed": failures,
        "image_model": config["image"]["model"],
        "scene_size": (config.get("scene_image") or {}).get("size"),
        **provenance,
        "note": "Story, translations, portrait and narration unchanged; scenes added afterwards.",
    })
    manifest = json.loads((folder / result["audio_file"]).read_text(encoding="utf-8"))
    render_viewer(folder, result, {k: v.model_dump() for k, v in stories.items()}, manifest)
    return {"book": folder.name, "scenes": len(illustrations), "failed": sorted(failures)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("books", nargs="+", type=Path)
    parser.add_argument("--config", type=Path, default=ROOT / "config/web.json",
                        help="Profile whose image, scene and checker settings are used (default: web.json)")
    parser.add_argument("--reuse-cast", type=Path, action="append", default=[],
                        help="Book folder whose cast/<id> portrait may be reused for the same character")
    parser.add_argument("--dry-run", action="store_true", help="Print what would be made and the image cost")
    args = parser.parse_args()
    config = load_config(args.config)
    config["bonuses"] = {**config["bonuses"], "illustrations": True}
    if config["mode"] != "live":
        parser.error("Scenes are generated only in live mode")
    total = 0.0
    for folder in args.books:
        outcome = add_scenes(folder.resolve(), config, [p.resolve() for p in args.reuse_cast], args.dry_run)
        total += outcome.get("max_image_cost_usd", 0)
        print(json.dumps(outcome, ensure_ascii=False), flush=True)
    if args.dry_run:
        print(f"At most {total:.2f} USD of images (plus small identity-check calls).")


if __name__ == "__main__":
    main()
