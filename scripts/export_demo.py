"""Build five authored books with native character narration; export presentation copies."""

from __future__ import annotations

import argparse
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
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline", action="store_true", help="Fill missing books with local eSpeak audio")
    args = parser.parse_args()
    names = ["rabbit-white", "cat-orange", "dog-brown", "duck-yellow", "turtle-brown"]
    destination = ROOT / "samples/demo"
    inputs = [
        ROOT / f"data/photos/{name}.jpg"
        for name in names
        if not args.offline or not any(destination.glob(f"{name}-*/result.json"))
    ]
    if not inputs:
        print("All five authored books are already packaged.")
        return
    working = ROOT / ("outputs/demo-espeak" if args.offline else "outputs/demo")
    profile = "demo-espeak.json" if args.offline else "demo-prepare.json"
    config = load_config(ROOT / "config" / profile)
    if args.offline:
        config["bonuses"]["character_voices"] = False
    summary = run_batch(inputs, working, config)
    if summary["completed"] != len(inputs):
        raise RuntimeError(json.dumps(summary, ensure_ascii=True))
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
        exported = {}
        for manifest_name in ["audio-manifest.json", "audio-manifest-character.json"]:
            if manifest_name == "audio-manifest-character.json" and args.offline:
                continue
            manifest = json.loads((source / manifest_name).read_text(encoding="utf-8"))
            for page in manifest["pages"]:
                if not page["file"]:
                    raise RuntimeError("Recorded narration is required")
                audio_source = source / page["file"]
                audio_target = target / Path(page["file"]).with_suffix(".mp3")
                audio_target.parent.mkdir(parents=True, exist_ok=True)
                if audio_source.suffix == ".mp3":
                    shutil.copy2(audio_source, audio_target)
                else:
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
            write_json(target / manifest_name, manifest)
            exported[manifest_name] = manifest
        manifest = exported["audio-manifest.json"]
        result = json.loads((target / "result.json").read_text(encoding="utf-8"))
        stories = {
            lang: json.loads((target / path).read_text(encoding="utf-8"))
            for lang, path in result["story_files"].items()
        }
        render_viewer(target, result, stories, manifest)
        if args.offline:
            continue
        proof = json.loads((target / "character-voice.json").read_text(encoding="utf-8"))
        from firefly.storage import digest

        proof["source_manifest_hash"] = digest(manifest)
        proof["files"] = {
            p["file"]: digest((target / p["file"]).read_bytes())
            for p in exported["audio-manifest-character.json"]["pages"]
        }
        write_json(target / "character-voice.json", proof)
        referenced = {p["file"] for m in exported.values() for p in m["pages"]}
        # Remove only superseded generated recordings inside this export folder.
        for old in (target / "audio").rglob("*.mp3"):
            if (
                old.resolve().is_relative_to(target.resolve())
                and old.relative_to(target).as_posix() not in referenced
            ):
                old.unlink()
        from firefly.config import world
        from firefly.models import AudioManifest, Story
        from firefly.neural_demo_audio import save_provenance, signature

        stories_typed = {
            lang: Story.model_validate_json((source / path).read_text(encoding="utf-8"))
            for lang, path in json.loads((source / "result.json").read_text(encoding="utf-8"))[
                "story_files"
            ].items()
        }
        save_provenance(
            target,
            AudioManifest.model_validate(manifest),
            config["demo_narration"],
            signature(stories_typed, world(), config),
        )
    rows = [
        json.loads(status.read_text(encoding="utf-8"))
        for status in sorted(destination.glob("*/status.json"))
    ]
    summary.update(photos=rows, completed=len(rows))
    write_json(destination / "batch-summary.json", summary)
    print(f"Exported {len(inputs)} authored books using {'local eSpeak' if args.offline else 'neural narration'}.")


if __name__ == "__main__":
    main()
