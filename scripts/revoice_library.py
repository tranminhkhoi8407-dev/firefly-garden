"""Re-voice finished bookshelf books with the project's one toy voice per language (free Edge voices).

The story text is never changed. Every page in every story language gets a new recording from the
configured voice (narrator voice per language, a second voice only for the supporting character's lines),
word timing measured by the speech engine, and a fresh manifest. Old recordings, including the eSpeak
fixture voice and character-companion copies, are removed, so the whole bookshelf sounds the same.

    python scripts/revoice_library.py samples/demo/rabbit-white-7183966ba3-demo samples/live/photo-faithful-2_5d
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pydantic import Field  # noqa: E402

from firefly.audio import Aligner, VoiceProvider, build_audio  # noqa: E402
from firefly.config import ROOT, load_config, world  # noqa: E402
from firefly.media import ffmpeg_executable  # noqa: E402
from firefly.models import AudioManifest, Page, Story  # noqa: E402
from firefly.providers import ProviderError  # noqa: E402
from firefly.render import render_viewer  # noqa: E402
from firefly.storage import Budget, EventLog, digest, write_json  # noqa: E402

COMPANION_FILES = ["audio-manifest-character.json", "character-voice.json"]


class ShelfPage(Page):
    """Authored festival chapters label pages chapter_N instead of the four story phases."""

    part: str


class ShelfStory(Story):
    """A finished bookshelf story: authored demo books have 11 or 30 pages, generated ones 8."""

    pages: list[ShelfPage] = Field(min_length=1)


def to_mp3(source: Path, target: Path) -> None:
    ffmpeg = ffmpeg_executable()
    target.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([ffmpeg, "-v", "error", "-y", "-i", str(source), "-codec:a", "libmp3lame", "-b:a", "64k",
                    str(target)], check=True, capture_output=True)
    subprocess.run([ffmpeg, "-v", "error", "-i", str(target), "-f", "null", "-"], check=True, capture_output=True)


def revoice(folder: Path, config: dict, cache: Path) -> dict:
    result = json.loads((folder / "result.json").read_text(encoding="utf-8"))
    stories = {lang: ShelfStory.model_validate_json((folder / rel).read_text(encoding="utf-8"))
               for lang, rel in result["story_files"].items()}
    data = world()
    if result.get("world_file") and (folder / result["world_file"]).exists():
        data = json.loads((folder / result["world_file"]).read_text(encoding="utf-8"))
    elif (folder / "world.used.json").exists():
        data = json.loads((folder / "world.used.json").read_text(encoding="utf-8"))
    old_manifest_file = folder / result.get("audio_file", "audio-manifest.json")
    old = json.loads(old_manifest_file.read_text(encoding="utf-8")) if old_manifest_file.exists() else {}
    languages = [lang for lang in ["en", "vi", "fr-FR", "es-ES"] if lang in stories]
    run_config = {**config, "audio_languages": languages}
    log = EventLog(folder / "revoice-events.jsonl", folder.name)
    provider = VoiceProvider(run_config, log, Budget(cache / "free-voice-ledger.json", 1))
    staging = folder / ".revoice-staging"
    shutil.rmtree(staging, ignore_errors=True)
    manifest: AudioManifest = build_audio(stories, data, run_config, provider, staging, cache,
                                          Aligner(run_config["alignment"]))
    # Swap in the new recordings only after every page was made and checked.
    shutil.rmtree(folder / "audio", ignore_errors=True)
    files = []
    for page in manifest.pages:
        target = (folder / page.file).with_suffix(".mp3")
        to_mp3(staging / page.file, target)
        page.file = target.relative_to(folder).as_posix()
        files.append({"file": page.file, "sha256": digest(target.read_bytes())})
    shutil.rmtree(staging, ignore_errors=True)
    manifest.mode = old.get("mode", result.get("mode", "live"))
    for name in COMPANION_FILES:
        (folder / name).unlink(missing_ok=True)
    dump = manifest.model_dump()
    write_json(old_manifest_file, dump)
    incomplete = [
        {"language": p.language, "page": p.page}
        for p in manifest.pages
        if {i for i, w in enumerate(p.text.split()) if any(c.isalnum() for c in w)} - {w.index for w in p.words}
    ]
    write_json(folder / "timing-check.json", {"pages": len(manifest.pages), "incomplete_pages": incomplete,
                                               "missing_languages": []})
    voice = run_config["voice"]
    provenance = {
        "revoiced_at": datetime.now(timezone.utc).isoformat(),
        "provider": voice["provider"],
        "narrator_voices": {lang: voice["voices"][lang] for lang in languages},
        "supporting_voices": {lang: voice["supporting_voices"][lang] for lang in languages},
        "speed": voice["speed"],
        "previous_provider": old.get("provider"),
        "reason": "One toy voice per language across the whole bookshelf; story text unchanged.",
        "files": files,
    }
    write_json(folder / "revoice-provenance.json", provenance)
    result = {**result, "companion_audio_file": None, "timing_file": "timing-check.json",
              "revoice_provenance_file": "revoice-provenance.json"}
    write_json(folder / "result.json", result)
    render_viewer(folder, result, {lang: s.model_dump() for lang, s in stories.items()}, dump)
    return {"book": folder.name, "pages": len(manifest.pages), "languages": languages,
            "previous": old.get("provider"), "incomplete_timing_pages": len(incomplete)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("books", nargs="+", type=Path, help="Book folders (each with result.json)")
    parser.add_argument("--config", type=Path, default=ROOT / "config/submission-lite.json")
    args = parser.parse_args()
    config = load_config(args.config)
    if config["voice"]["provider"] != "edge_tts":
        parser.error("The bookshelf voice is the Edge profile: set FIREFLY_MODELS=config/models/shopaikey.json")
    cache = ROOT / "outputs/.cache/audio-revoice"
    cache.mkdir(parents=True, exist_ok=True)
    for folder in args.books:
        folder = folder.resolve()
        for attempt in range(1, 5):
            print(f"{datetime.now():%H:%M:%S} re-voicing {folder.name} (attempt {attempt}) ...", flush=True)
            try:
                print("   ", json.dumps(revoice(folder, config, cache), ensure_ascii=False), flush=True)
                break
            except ProviderError as error:
                # The free service sometimes throttles long runs; finished segments stay in the cache.
                print(f"    {error}; waiting before resuming", flush=True)
                time.sleep(90 * attempt)
        else:
            raise SystemExit(f"{folder.name}: the voice service kept refusing; the old recordings were kept")


if __name__ == "__main__":
    main()
