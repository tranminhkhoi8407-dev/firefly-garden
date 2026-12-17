"""Package completed live results for offline review, keeping original runs intact."""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
from pathlib import Path

from firefly.config import ROOT, world
from firefly.media import ffmpeg_executable
from firefly.models import AudioManifest, Story
from firefly.render import render_viewer
from firefly.storage import digest, write_json
from firefly.validation import brief_breaks, validate_story


def export_book(source: Path, destination: Path, result: dict):
    config = world()
    stories = {
        language: Story.model_validate_json((source / file).read_text(encoding="utf-8"))
        for language, file in result["story_files"].items()
    }
    assert set(stories) == {"en", "vi", "fr-FR", "es-ES"}, source
    for language, story in stories.items():
        assert not brief_breaks(validate_story(story, config, None if language == "en" else stories["en"])), language
    audio = AudioManifest.model_validate_json((source / result["audio_file"]).read_text(encoding="utf-8"))
    assert audio.mode == "live" and all(page.valid for page in audio.pages), source
    actual_pages = {(page.language, page.page) for page in audio.pages}
    assert {(lang, n) for lang in ("en", "vi") for n in range(1, 9)} <= actual_pages, source
    assert len(actual_pages) == len(audio.pages), source

    # Keep the working manifests and WAV hashes in the original output directory.
    prefixes = {"stories", "illustrations", "cast", "poses"}
    files = {
        "input.jpg",
        "scan.json",
        "scan-raw.json",
        "scan-refined.json",
        "appearance.json",
        "character-warning.json",
        "scene-plan.json",
        "world.used.json",
        "result.json",
        "character.png",
        "character.prompt.txt",
        "character-meta.json",
        "character-check.json",
        "outline.json",
        "illustration-prompts.json",
        "events.jsonl",
        "config.used.json",
        "status.json",
        "timing-check.json",
        "character-cutout.png",
        "character-cutout.json",
        "pose-frames.json",
        "character-painted.png",
        "character-painted-meta.json",
        "character-painted.prompt.txt",
    }
    if result.get("animation_file"):
        files.update(
            {"sprites.png", "sprites-meta.json", "sprites-check.json", "sprites.prompt.txt", "character.gif"}
        )
    if (source / "back-translation").exists():
        for path in (source / "back-translation").glob("*.json"):
            if f"back_translation_{path.stem}" not in result.get("bonus_failures", {}):
                files.add(path.relative_to(source).as_posix())
    for review in (source / "quality").glob("*/result.json"):
        decision = json.loads(review.read_text(encoding="utf-8"))
        files.add(review.relative_to(source).as_posix())
        for key in ("version", "raw_version", "review"):
            # The decision names the accepted (normalized) version; keep every file it points to.
            if decision.get(key) and review.with_name(decision[key]).is_file():
                files.add(review.with_name(decision[key]).relative_to(source).as_posix())
        for n in range(decision["repairs"] + 1):
            pass_file = review.with_name(f"review-{n}.json")
            evidence = json.loads(pass_file.read_text(encoding="utf-8"))
            for related in (
                pass_file,
                review.with_name(f"version-{n}.json"),
                review.with_name(evidence.get("version", f"version-{n}.json")),
            ):
                files.add(related.relative_to(source).as_posix())
    files.update(path.name for path in source.glob("*-failure.json"))
    for path in source.rglob("*"):
        relative = path.relative_to(source)
        if "attempts" in relative.parts:
            continue  # Rejected drafts stay in the working output folder.
        if path.is_file() and (relative.as_posix() in files or relative.parts[0] in prefixes):
            output = destination / relative
            output.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, output)
    pictures = [result.get("character_cutout_file"), *(result.get("pose_frames") or {}).values()]
    missing = [file for file in pictures if file and not (destination / file).is_file()]
    assert not missing, f"{source.name}: pictures not exported {missing}"

    ffmpeg = ffmpeg_executable()
    exported_audio = []
    for page in audio.pages:
        assert page.text == stories[page.language].pages[page.page - 1].text, (page.language, page.page)
        original = source / page.file
        output = (destination / page.file).with_suffix(".mp3")
        output.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(
            [
                ffmpeg,
                "-v",
                "error",
                "-y",
                "-i",
                str(original),
                "-codec:a",
                "libmp3lame",
                "-b:a",
                "64k",
                str(output),
            ],
            check=True,
            capture_output=True,
        )
        subprocess.run(
            [ffmpeg, "-v", "error", "-i", str(output), "-f", "null", "-"], check=True, capture_output=True
        )
        page.file = output.relative_to(destination).as_posix()
        exported_audio.append({"file": page.file, "sha256": digest(output.read_bytes())})

    result = {**result, "companion_audio_file": None}
    manifest = audio.model_dump()
    write_json(destination / result["audio_file"], manifest)
    write_json(
        destination / "export-check.json",
        {
            "mode": "live",
            "audio_files_decoded": len(exported_audio),
            "source_audio_provider": audio.provider,
            "audio": exported_audio,
        },
    )
    render_viewer(
        destination, result, {lang: story.model_dump() for lang, story in stories.items()}, manifest
    )
    write_json(destination / "result.json", result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=ROOT / "outputs/live")
    parser.add_argument("--destination", type=Path, default=ROOT / "samples/live")
    args = parser.parse_args()
    source, destination = args.source.resolve(), args.destination.resolve()
    if destination.is_relative_to(source) or source.is_relative_to(destination):
        parser.error("Use separate source and destination directories.")
    rows = []
    for path in sorted(source.glob("*/result.json")):
        result = json.loads(path.read_text(encoding="utf-8"))
        if result.get("mode") == "live" and result.get("status") == "complete":
            export_book(path.parent, destination / path.parent.name, result)
            rows.append(path.parent.name)
    if not rows:
        parser.error("No completed live results found.")
    print(f"Verified and exported {len(rows)} live books: {', '.join(rows)}")


if __name__ == "__main__":
    main()
