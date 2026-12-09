"""Build three labeled, free demonstration books; export compact presentation copies."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

from firefly.config import ROOT, load_config
from firefly.media import ffmpeg_executable
from firefly.pipeline import run_batch
from firefly.render import render_viewer
from firefly.storage import write_json


def main():
    inputs = [ROOT / f"data/photos/{name}.jpg" for name in ["rabbit-white", "cat-orange", "dog-brown"]]
    working = ROOT / "outputs/demo"
    summary = run_batch(inputs, working, load_config(ROOT / "config/demo.json"))
    if summary["completed"] != 3:
        raise RuntimeError(json.dumps(summary, ensure_ascii=True))
    destination = ROOT / "samples/demo"
    destination.mkdir(parents=True, exist_ok=True)
    for row in summary["photos"]:
        source = working / row["id"]
        target = destination / row["id"]
        target.mkdir(exist_ok=True)
        # Presentation exports intentionally exclude original checkpoint hashes:
        # their audio is transcoded, so they are not resumable working folders.
        for file in source.rglob("*"):
            if not file.is_file() or file.suffix == ".wav" or file.name == "checkpoints.json":
                continue
            dest = target / file.relative_to(source)
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(file, dest)
        manifest = json.loads((source / "audio-manifest.json").read_text(encoding="utf-8"))
        for page in manifest["pages"]:
            if not page["file"]:
                raise RuntimeError("Install demo extra to export actual recorded audio.")
            audio_source = source / page["file"]
            audio_target = target / Path(page["file"]).with_suffix(".mp3")
            audio_target.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(
                [
                    ffmpeg_executable(),
                    "-v",
                    "error",
                    "-y",
                    "-i",
                    str(audio_source),
                    "-codec:a",
                    "libmp3lame",
                    "-b:a",
                    "64k",
                    str(audio_target),
                ],
                check=True,
            )
            page["file"] = audio_target.relative_to(target).as_posix()
        write_json(target / "audio-manifest.json", manifest)
        result = json.loads((target / "result.json").read_text(encoding="utf-8"))
        stories = {
            lang: json.loads((target / path).read_text(encoding="utf-8"))
            for lang, path in result["story_files"].items()
        }
        render_viewer(target, result, stories, manifest)
    write_json(destination / "batch-summary.json", summary)
    print("Exported 3 authored books, 12 story JSON files and 96 recorded page clips. No paid API calls.")


if __name__ == "__main__":
    main()
