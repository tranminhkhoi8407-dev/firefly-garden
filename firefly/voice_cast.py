"""Optional companion narration, separate from the fixed narrator deliverable."""

from __future__ import annotations

import json
import subprocess
from functools import lru_cache

from .audio import wav_duration, write_wav
from .config import ROOT
from .media import ffmpeg_executable
from .models import AudioManifest, AudioPage, WordTiming
from .storage import digest, write_json


def cast():
    return json.loads((ROOT / "config/character-voices.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def has_rubberband():
    result = subprocess.run(
        [ffmpeg_executable(), "-hide_banner", "-filters"], capture_output=True, text=True, check=True
    )
    return " rubberband " in result.stdout


def transform(raw, profile):
    ratio = 2 ** (profile["semitones"] / 12)
    tempo = profile["tempo"]
    if has_rubberband():
        filters = [f"rubberband=tempo={tempo}:pitch={ratio}:formant=preserved:pitchq=quality"]
    else:
        filters = [f"asetrate={24000 * ratio}", "aresample=24000", f"atempo={tempo / ratio}"]
    filters += [f"equalizer=f={frequency}:t=q:w=1:g={gain}" for frequency, gain in profile["eq"]]
    filters += ["alimiter=limit=0.94:level=false"]
    result = subprocess.run(
        [
            ffmpeg_executable(),
            "-v",
            "error",
            "-f",
            "s16le",
            "-ar",
            "24000",
            "-ac",
            "1",
            "-i",
            "pipe:0",
            "-af",
            ",".join(filters),
            "-f",
            "s16le",
            "-ar",
            "24000",
            "-ac",
            "1",
            "pipe:1",
        ],
        input=raw,
        capture_output=True,
        check=True,
    )
    if not result.stdout:
        raise ValueError("Character voice produced empty audio")
    return result.stdout


def build_character_narration(folder, manifest, main_id):
    profiles = cast()
    profile = profiles["profiles"][main_id]
    fingerprint = digest(
        {"manifest": manifest.model_dump(), "profile": profile, "version": profiles["version"]}
    )
    proof = folder / "character-voice.json"
    target_manifest = folder / "audio-manifest-character.json"
    if proof.exists() and target_manifest.exists():
        native = json.loads(proof.read_text(encoding="utf-8"))
        if (
            native.get("method") == "native_openai_performance"
            and native.get("source_manifest_hash") == digest(manifest.model_dump())
            and native.get("profiles_hash") == digest(profiles)
        ):
            ready = AudioManifest.model_validate_json(target_manifest.read_text(encoding="utf-8"))
            if all(
                digest((folder / page.file).read_bytes()) == native.get("files", {}).get(page.file)
                for page in ready.pages
            ):
                return ready
    if proof.exists() and target_manifest.exists():
        previous = json.loads(proof.read_text(encoding="utf-8"))
        if previous.get("fingerprint") == fingerprint:
            previous_manifest = AudioManifest.model_validate_json(target_manifest.read_text(encoding="utf-8"))
            if all(
                (folder / p.file).exists()
                and digest((folder / p.file).read_bytes()) == previous.get("files", {}).get(p.file)
                for p in previous_manifest.pages
            ):
                return previous_manifest
    result = AudioManifest(mode=manifest.mode, provider=manifest.provider + "+companion_voice", pages=[])
    evidence = []
    for page in manifest.pages:
        if not page.file:
            continue
        raw = subprocess.run(
            [
                ffmpeg_executable(),
                "-v",
                "error",
                "-i",
                str(folder / page.file),
                "-f",
                "s16le",
                "-ar",
                "24000",
                "-ac",
                "1",
                "-",
            ],
            capture_output=True,
            check=True,
        ).stdout
        transformed = transform(raw, profile)
        destination = (
            folder / f"audio/{page.language}/page-{page.page:02}-{main_id}-{digest(transformed)[:10]}.wav"
        )
        write_wav(destination, transformed)
        duration = wav_duration(destination)
        # Preserve measured word intervals under the deterministic audio time stretch.
        scale = len(transformed) / len(raw)
        words = [
            WordTiming(
                word=w.word,
                index=w.index,
                start=min(duration, w.start * scale),
                end=min(duration, w.end * scale),
            )
            for w in page.words
        ]
        result.pages.append(
            AudioPage(
                **{
                    **page.model_dump(),
                    "file": destination.relative_to(folder).as_posix(),
                    "duration": duration,
                    "words": words,
                    "voices": [v + "#" + main_id for v in page.voices],
                    "timing_source": page.timing_source + "+deterministic_time_stretch",
                }
            )
        )
        evidence.append(
            {"language": page.language, "page": page.page, "source_file": page.file, "time_scale": scale}
        )
    write_json(target_manifest, result.model_dump())
    write_json(
        proof,
        {
            "fingerprint": fingerprint,
            "main_id": main_id,
            "profile": profile,
            "method": "Neural base narration, formant-preserving pitch/tempo and gentle EQ; no added animal sounds",
            "scope": "Optional companion mode. The original fixed narrator manifest remains separate.",
            "timing": "Measured source intervals transformed with actual decoded duration ratio",
            "pages": evidence,
            "files": {p.file: digest((folder / p.file).read_bytes()) for p in result.pages},
        },
    )
    return result


def build_native_character_narration(folder, manifest, stories, world, config, provider, cache, aligner):
    """Render real character performances for newly generated stories as well."""
    from .audio import build_audio

    companion = build_audio(stories, world, config, provider, folder, cache, aligner, companion=True)
    write_json(folder / "audio-manifest-character.json", companion.model_dump())
    write_json(
        folder / "character-voice.json",
        {
            "method": "native_openai_performance",
            "main_id": stories["en"].main_id,
            "source_manifest_hash": digest(manifest.model_dump()),
            "profiles_hash": digest(cast()),
            "profile": cast()["profiles"][stories["en"].main_id],
            "files": {p.file: digest((folder / p.file).read_bytes()) for p in companion.pages},
            "note": "Native main character narration; supporting dialogue retained. Fixed narrator remains separate.",
        },
    )
    return companion
