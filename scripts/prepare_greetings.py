"""Garden greetings: a real animal call, then the storyteller voice of "Lời chào của Đom Đóm".

The landing page plays, for each friend:
  1. its call from frontend/public/narration/calls/ (rabbit, cat, dog, duck; Tilo has none),
  2. "Chào <child name>!" in the narrator voice (the server caches each name once; without a
     name the pre-recorded "Chào bé!" is used),
  3. the friend's greeting from frontend/src/i18n.ts (FRIEND_GREETINGS), pre-recorded here with
     the same voice, model, speed and voice prompt as the firefly guidance clips.

    python scripts/prepare_greetings.py --calls-only   # sounds only, no paid request
    python scripts/prepare_greetings.py --dry-run      # list texts and voice, no request
    python scripts/prepare_greetings.py                # Vietnamese (six short requests)

Call sources live in data/sounds/<animal>.* (see data/sounds/README.md). Paid requests follow the
usual rules: OPENAI_API_KEY in .env, the pause flag, the shared ledger. Unchanged texts are
reused from the cache and are not paid for again.
"""

from __future__ import annotations

import argparse
import copy
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from firefly.audio import VoiceProvider, wav_duration  # noqa: E402
from firefly.config import budget_path, load_config, world  # noqa: E402
from firefly.media import ffmpeg_executable  # noqa: E402
from firefly.pronunciation import prepare  # noqa: E402
from firefly.providers import prompt  # noqa: E402
from firefly.storage import Budget, EventLog, digest, write_json  # noqa: E402

I18N = ROOT / "frontend/src/i18n.ts"
NARRATION = ROOT / "frontend/public/narration"
SOUNDS = ROOT / "data/sounds"
CALLS = {"mimi": "rabbit", "nori": "cat", "bobo": "dog", "lulu": "duck"}  # Tilo the turtle: none
# Must equal GREETING_HELLO(<no name>) in frontend/src/i18n.ts; the page checks the text.
DEFAULT_HELLO = {"vi": "Chào bé!", "en": "Hi there!", "fr-FR": "Coucou\u00a0!", "es-ES": "¡Hola!"}


def prepare_call(animal: str) -> str | None:
    """Trim and loudness-match data/sounds/<animal>.* into a short web clip; None if absent."""
    sources = sorted(SOUNDS.glob(f"{animal}.*"))
    sources = [p for p in sources if p.suffix.lower() in {".wav", ".mp3", ".ogg", ".oga", ".flac", ".m4a"}]
    if not sources:
        return None
    out = NARRATION / "calls" / f"{animal}.mp3"
    out.parent.mkdir(parents=True, exist_ok=True)
    seconds = 1.6
    filters = (
        "silenceremove=start_periods=1:start_threshold=-45dB,"
        f"atrim=0:{seconds},afade=t=out:st={seconds - 0.25}:d=0.25,loudnorm=I=-18:TP=-2"
    )
    subprocess.run([ffmpeg_executable(), "-v", "error", "-y", "-i", str(sources[0]), "-af", filters,
                    "-ac", "1", "-ar", "24000", "-codec:a", "libmp3lame", "-b:a", "64k", str(out)],
                   check=True, capture_output=True)
    return f"/narration/calls/{out.name}"


def read_greetings(source: Path = I18N) -> dict[str, dict[str, str]]:
    """Parse FRIEND_GREETINGS from i18n.ts: {friend: {locale: greeting}}."""
    text = source.read_text(encoding="utf-8").replace("\r\n", "\n")
    start = text.index("export const FRIEND_GREETINGS")
    block = text[start : text.index("\n};", start)]
    result: dict[str, dict[str, str]] = {}
    friend = locale = None
    for line in block.split("\n"):
        if m := re.fullmatch(r"  (\w+): \{", line):
            friend = m.group(1)
            result[friend] = {}
        elif m := re.fullmatch(r'    "?([\w-]+)"?: \{', line):
            locale = m.group(1)
        elif (m := re.fullmatch(r'\s*greeting:\s*("(?:[^"\\]|\\.)*"),?', line)) and friend and locale:
            result[friend][locale] = json.loads(m.group(1))
    if not result or not all(result.values()):
        raise ValueError("Could not read FRIEND_GREETINGS from i18n.ts")
    return result


def guidance_voice() -> str:
    """The voice already used by the firefly guidance clips."""
    clips = json.loads((NARRATION / "guidance.json").read_text(encoding="utf-8"))
    voices = {clip["voice"] for clip in clips.values()}
    if len(voices) != 1:
        raise ValueError(f"Guidance clips use several voices {sorted(voices)}; pass --voice")
    return voices.pop()


def narrator_config() -> dict:
    """Same model, speed, prompt and limits as the guidance clips (firefly.neural_demo_audio)."""
    config = copy.deepcopy(load_config())
    if config["voice"]["provider"] == "openai_realtime":
        config["voice"].update(model="gpt-realtime-2.1-mini", max_output_tokens=4096, reserve_per_call_usd=0.10,
                               delivery="", min_transcript_similarity=0.9)
    else:  # A gateway without Realtime (FIREFLY_MODELS): the same speech model and voice as the stories.
        config["voice"].update(delivery="")
    config["max_retries"] = 2
    return config


def record(text: str, locale: str, label: str, voice: str, config: dict, budget, data: dict) -> tuple[Path, str]:
    """One cached narrator recording -> (wav, cache key)."""
    # Names are said the way the story narration says them (pronunciation respellings).
    spoken = prepare(text, locale, data).text
    key = digest({"text": spoken, "voice": voice, "language": locale, "config": config["voice"],
                  "prompt": prompt("voice", language=locale)})[:12]
    cache = ROOT / "outputs/.cache/greetings"
    cache.mkdir(parents=True, exist_ok=True)
    wav, meta = cache / f"{label}-{key}.wav", cache / f"{label}-{key}.json"
    if not (wav.exists() and meta.exists()
            and json.loads(meta.read_text(encoding="utf-8")).get("sha256") == digest(wav.read_bytes())):
        log = EventLog(ROOT / "outputs/greeting-events.jsonl", label)
        result = VoiceProvider(config, log, budget).synthesize(spoken, locale, voice, wav)
        if result.get("verbatim_check") not in (None, "passed"):
            raise ValueError(f"{label}: the recording did not match the text; nothing was saved")
        write_json(meta, {**result, "sha256": digest(wav.read_bytes())})
    return wav, key


def to_mp3(wav: Path, name: str) -> str:
    out = NARRATION / "greetings" / name
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([ffmpeg_executable(), "-v", "error", "-y", "-i", str(wav), "-codec:a", "libmp3lame",
                    "-b:a", "64k", str(out)], check=True, capture_output=True)
    return f"/narration/greetings/{name}"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--locales", nargs="+", default=["vi"], help="Locales to record (default: vi)")
    parser.add_argument("--voice", help="Override the voice (default: the firefly guidance voice)")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--calls-only", action="store_true", help="Prepare the animal calls; no paid request")
    args = parser.parse_args()

    manifest_file = NARRATION / "greetings.json"
    manifest = json.loads(manifest_file.read_text(encoding="utf-8")) if manifest_file.exists() else {}
    if not args.dry_run:
        calls = {friend: url for friend, animal in CALLS.items() if (url := prepare_call(animal))}
        manifest["calls"] = calls
        for friend, animal in CALLS.items():
            print(f"Call {friend}: {calls.get(friend) or f'missing data/sounds/{animal}.*'}")
        write_json(manifest_file, manifest)
        if args.calls_only:
            return 0

    greetings = read_greetings()
    voice = args.voice or guidance_voice()
    config = narrator_config()
    data = world()
    jobs = [(f, loc, texts[loc]) for f, texts in greetings.items() for loc in args.locales if loc in texts]
    print(f"{len(jobs)} greeting(s) + generic hello, voice {voice}, model {config['voice']['model']}, "
          f"speed {config['voice']['speed']}")
    if args.dry_run:
        for locale in args.locales:
            print(f"  hello [{locale}]: {DEFAULT_HELLO[locale]}")
        for friend, locale, text in jobs:
            print(f"  {friend} [{locale}]{' + ' + CALLS[friend] + ' sound' if friend in CALLS else ''}: {text}")
        return 0

    budget = Budget(budget_path(config, ROOT / "outputs"), config["max_cost_usd"])
    for locale in args.locales:
        wav, key = record(DEFAULT_HELLO[locale], locale, f"hello-{locale}", voice, config, budget, data)
        manifest.setdefault("hello", {})[locale] = {
            "text": DEFAULT_HELLO[locale], "file": to_mp3(wav, f"hello-{locale}-{key}.mp3"), "voice": voice}
        print(f"Prepared hello [{locale}]", flush=True)
    for friend, locale, text in jobs:
        wav, key = record(text, locale, f"{friend}-{locale}", voice, config, budget, data)
        manifest.setdefault("greetings", {}).setdefault(friend, {})[locale] = {
            "text": text,  # The page plays a clip only while this still equals the displayed greeting.
            "file": to_mp3(wav, f"{friend}-{locale}-{key}.mp3"),
            "duration": wav_duration(wav),
            "voice": voice,
        }
        print(f"Prepared {friend} [{locale}] {wav_duration(wav):.1f}s", flush=True)
        write_json(manifest_file, manifest)
    write_json(manifest_file, manifest)
    print(f"Wrote {manifest_file.relative_to(ROOT)}. Reload `npm run dev` (or rebuild for npm start).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
