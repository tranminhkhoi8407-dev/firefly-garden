"""Build the R4A listening catalog from saved files only. No TTS/network/key access."""

from __future__ import annotations

import argparse
import array
import hashlib
import json
import math
import shutil
import subprocess
import sys
import wave

from firefly.config import ROOT
from firefly.media import ffmpeg_executable
from firefly.pronunciation import prepare


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def inspect_audio(path):
    if path.suffix == ".wav":
        with wave.open(str(path), "rb") as f:
            if f.getsampwidth() != 2 or f.getnchannels() != 1:
                raise ValueError("Expected mono PCM16 audition")
            rate = f.getframerate()
            raw = f.readframes(f.getnframes())
    else:
        rate = 24000
        raw = subprocess.run(
            [ffmpeg_executable(), "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1",
             "-ar", str(rate), "-"], check=True, capture_output=True,
        ).stdout
    values = array.array("h", raw)
    if sys.byteorder != "little":
        values.byteswap()
    if not values:
        raise ValueError("Empty audition audio")
    peak = max(abs(x) for x in values)
    rms = math.sqrt(sum(x * x for x in values) / len(values))
    if peak == 0:
        raise ValueError("Silent audition audio")
    return {
        "duration": len(values) / rate, "sample_rate": rate, "channels": 1,
        "peak_dbfs": round(20 * math.log10(peak / 32768), 2),
        "rms_dbfs": round(20 * math.log10(rms / 32768), 2),
        "full_scale_sample_fraction": sum(abs(x) >= 32767 for x in values) / len(values),
        "note": "Decoded sample metrics, not LUFS, perceived quality, lexical-tone scores or listening judgments.",
    }


def cost_estimate(texts):
    """Planning assumptions, not tokenization, latency measurements or a bill."""
    chars = sum(len(t) for t in texts)
    seconds_low = chars / 22 + len(texts)
    seconds_high = chars / 12 + 2 * len(texts)
    # Scenario: 50 output audio tokens/second; provider token usage is authoritative.
    # Budget range for tokenization and instruction overhead, not a measured token count.
    text_low = chars / 4 + 500 * len(texts)
    text_high = chars + 1000 * len(texts)
    return {
        "clips": len(texts), "characters": chars,
        "duration_seconds_scenario": [round(seconds_low, 1), round(seconds_high, 1)],
        "openai_usd_scenario": [round(seconds_low * .001 + text_low * .6e-6, 4),
                                round(seconds_high * .001 + text_high * 3e-6, 4)],
        "one_attempt_reservation_usd": round(len(texts) * .10, 2),
        "eleven_v4_or_v3_usd_text_only": round(chars / 1000 * .08, 4),
        "eleven_v4_turbo_or_flash_usd_text_only": round(chars / 1000 * .04, 4),
        "azure_usd_if_16_per_million_assumption": round(chars / 1e6 * 16, 4),
    }


def build_catalog():
    config = read(ROOT / "config/voice-benchmark.json")
    world = read(ROOT / "config/world.json")
    auditions = read(ROOT / "frontend/public/narration/voices.json")
    samples = []
    copies = []
    for clip in auditions["clips"]:
        path = ROOT / "frontend/public" / clip["file"].lstrip("/")
        samples.append({
            "id": "saved-" + clip["id"], "owner": clip["id"], "language": "vi",
            "provider": "openai_realtime", "model": auditions["model"], "voice": clip["voice"],
            "file": clip["file"], "text": auditions["text"], "transcript": clip["transcript"],
            "transcript_matches_text": clip["transcript"] == auditions["text"],
            "scope": "Existing common-script audition; original character direction, no R4A emotion take.",
            "emotion": "reference", "source": "frontend/public/narration/voices.json",
            "sha256": sha(path), "metrics": inspect_audio(path), "timing_source": "unavailable",
        })
    guidance = read(ROOT / "frontend/public/narration/guidance.json")
    text, clip = next(iter(guidance.items()))
    path = ROOT / "frontend/public" / clip["file"].lstrip("/")
    samples.append({
        "id": "saved-narrator", "owner": "narrator", "language": "vi",
        "provider": "openai_realtime", "model": "not recorded in guidance manifest",
        "voice": clip["voice"], "file": clip["file"], "text": text, "transcript": None,
        "transcript_matches_text": None, "emotion": "reference",
        "scope": "Saved guidance, different script. Provider supported by preparation script; no per-file model receipt.",
        "source": "frontend/public/narration/guidance.json", "sha256": sha(path),
        "metrics": inspect_audio(path), "timing_source": "unavailable",
    })
    folder = ROOT / "samples/demo/dog-brown-746a342ce5-demo"
    manifest = read(folder / "audio-manifest.json")
    context = {}
    for language in config["languages"]:
        story = read(folder / f"stories/{language}.json")
        context[language] = []
        for page in story["pages"]:
            if page["number"] not in [2, 4, 6]:
                continue
            context[language].append({
                "page": page["number"], "area_id": page["area_id"],
                "segments": page["segments"], "pose": page["pose"], "expression": page["expression"],
            })
            if page["number"] == 4:
                continue
            audio = next(p for p in manifest["pages"]
                         if p["language"] == language and p["page"] == page["number"])
            source = folder / audio["file"]
            target = f"bobo-p{page['number']}-{language}.mp3"
            copies.append((source, target))
            samples.append({
                "id": f"offline-{language}-{page['number']}",
                "owner": "bobo" if page["number"] == 2 else "pip", "language": language,
                "provider": manifest["provider"],
                "model": "Edge neural voice (edge-tts)" if manifest["provider"] == "edge_tts" else "eSpeak NG fixture",
                "voice": " + ".join(audio["voices"]), "file": "/voice-studio/" + target,
                "text": audio["text"], "transcript": None, "transcript_matches_text": None,
                "emotion": "reference", "scope": "Complete existing story page with dialogue AND narration: the bookshelf's toy voice, not a character audition.",
                "source": "samples/demo/dog-brown-746a342ce5-demo/audio-manifest.json",
                "sha256": sha(source), "metrics": inspect_audio(source),
                "timing_source": audio["timing_source"], "words": audio["words"],
            })
    profiles = []
    matrix = []
    for profile in config["profiles"]:
        candidates = [{"id": "openai-" + v, "provider": "openai_realtime", "model": config["model"],
                       "voice": v, "label": "OpenAI · " + v} for v in profile["openai_candidates"]]
        candidates.append({"id": "eleven-design", "provider": "elevenlabs", "model": "eleven_v4",
                           "voice": None, "label": "ElevenLabs · thiết kế gốc (đề xuất)"})
        for language in config["languages"]:
            for candidate in candidates:
                available = [s["id"] for s in samples if s["language"] == language
                             and s["voice"] == candidate["voice"] and s["provider"] == candidate["provider"]]
                matrix.append({"character": profile["id"], "language": language,
                               "candidate": candidate["id"], "reference_sample_ids": available,
                               "new_script_status": "not_generated", "human_score": None,
                               "production_approval": False})
        controls = [s["id"] for s in samples if s["owner"] == profile["id"] and s["provider"] == "espeak_fixture"]
        if controls:
            candidates.append({"id": "espeak-control", "provider": "espeak_fixture", "model": "eSpeak NG",
                               "voice": "role-based toy/support", "label": "eSpeak · trang truyện đối chiếu"})
        profiles.append({**profile, "candidates": candidates,
                         "spoken_script": {lang: prepare(text, lang, world).text
                                           for lang, text in profile["script"].items()}})
    initial = [p["script"][lang] for p in profiles if p["id"] in ["bobo", "pip"]
               for lang in config["languages"] for _ in range(2)]
    extended = [p["script"][lang] for p in profiles for lang in config["languages"] for _ in range(2)]
    contextual = [seg["text"] for lang in context for p in context[lang] for seg in p["segments"]
                  if seg["speaker"] != "narrator" for _ in range(2)]
    story_texts = {}
    for language in config["runtime_languages_preserved"]:
        story = read(folder / f"stories/{language}.json")
        story_texts[language] = [s["text"] for page in story["pages"] for s in page["segments"]]
    costs = {
        "checked_date": "2026-12-11", "currency": "USD", "paid_generation_authorized": False,
        "initial_bobo_pip_2voices_2languages": cost_estimate(initial),
        "all_7characters_2voices_2languages": cost_estimate(extended),
        "existing_story_dialogue_2voices_2languages": cost_estimate(contextual),
        "full_bobo_story_EN_VI": cost_estimate(story_texts["en"] + story_texts["vi"]),
        "full_bobo_story_4languages": cost_estimate([t for ts in story_texts.values() for t in ts]),
        "full_story_output_page_files": {"EN_VI": 16, "four_languages": 32},
        "assumptions": "One take only, no retries, no Voice Design previews/subscription/tax/alignment compute. OpenAI planning scenario: 50 audio tokens/sec at $20/M plus text-input $0.60/M and output $2.40/M; text/duration ranges are assumptions. Azure $16/M is an illustrative input, NOT a verified regional quote; official table withheld a unit price. Eleven $0.08/1k v4/v3, $0.04/1k Turbo/Flash are public API list rates; account terms apply. Recheck prices and account access before approval.",
    }
    return {"version": 1, "stage": config["stage"], "profiles": profiles,
            "emotions": config["emotions"], "performance_rules": config["performance_rules"],
            "samples": samples, "context": context, "matrix": matrix, "costs": costs}, copies


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify reproducible catalog/files without writing")
    args = parser.parse_args()
    catalog, copies = build_catalog()
    public = ROOT / "frontend/public/voice-studio"
    target = public / "catalog.json"
    if args.check:
        if read(target) != catalog or any(sha(public / name) != sha(source) for source, name in copies):
            raise SystemExit("Benchmark catalog or copied audio is stale; rerun preparation.")
    else:
        public.mkdir(parents=True, exist_ok=True)
        for source, name in copies:
            shutil.copyfile(source, public / name)
        target.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        docs = ROOT / "docs/r4a"
        docs.mkdir(parents=True, exist_ok=True)
        (docs / "audition-matrix.json").write_text(json.dumps(catalog["matrix"], indent=2) + "\n")
        (docs / "cost-estimates.json").write_text(json.dumps(catalog["costs"], indent=2) + "\n")
    print(json.dumps({"verified": args.check, "samples": len(catalog["samples"]),
                      "matrix_rows": len(catalog["matrix"]), "paid_api_calls": 0}))


if __name__ == "__main__":
    main()
