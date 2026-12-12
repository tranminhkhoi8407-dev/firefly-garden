"""Paid OpenAI narration of authored fixtures, bundled for offline demo playback.

Story authorship and speech generation have separate provenance. Preparation is
explicit and budgeted; regular demo playback never sends text to a provider.
"""

from __future__ import annotations

import json
import re
import shutil
import threading
from concurrent.futures import ThreadPoolExecutor

from .audio import wav_duration, write_wav
from .config import ROOT
from .models import AudioManifest, AudioPage, WordTiming
from .pronunciation import map_measured_words, prepare
from .storage import EventLog, digest, write_json

PROVIDER = "prepared_storybook_fixture"
TIMING = "measured_speech_boundaries"
VERSION = 3


def signature(stories, world, config):
    settings = {k: v for k, v in config["demo_narration"].items() if k != "allow_network"}
    return digest(
        {
            "version": VERSION,
            "stories": {k: v.model_dump() for k, v in stories.items()},
            "pronunciation": world,
            "settings": settings,
            "cast": json.loads((ROOT / "config/character-voices.json").read_text(encoding="utf-8")),
        }
    )


def measured_words(events):
    """A Vietnamese boundary can span several syllables; retain its real interval.

    Words inside that boundary share its measured interval. No invented internal
    timestamps are obtained by evenly dividing the duration.
    """
    return [
        {"word": word, "start": event["start"], "end": event["end"]}
        for event in events
        for word in re.findall(r"\S+", event["text"])
    ]


def copy_bundled(stories, world, config, folder, library=None):
    expected = signature(stories, world, config)
    required = {
        (lang, p.number)
        for lang, story in stories.items()
        if lang in config["audio_languages"]
        for p in story.pages
    }
    for file in (library or ROOT / "samples/demo").glob("*/audio-provenance.json"):
        try:
            provenance = json.loads(file.read_text(encoding="utf-8"))
            if provenance["signature"] != expected:
                continue
            source = file.parent.resolve()
            manifest_file = source / "audio-manifest.json"
            if digest(json.loads(manifest_file.read_text(encoding="utf-8"))) != provenance["manifest_sha256"]:
                continue
            manifest = AudioManifest.model_validate_json(manifest_file.read_text(encoding="utf-8"))
            if manifest.provider != PROVIDER or {(p.language, p.page) for p in manifest.pages} != required:
                continue
            companion = AudioManifest.model_validate_json(
                (source / "audio-manifest-character.json").read_text(encoding="utf-8")
            )
            if {(p.language, p.page) for p in companion.pages} != required or not {
                p.file for p in [*manifest.pages, *companion.pages]
            }.issubset(provenance["files"]):
                raise ValueError("Bundled narration is missing page evidence")
            artifacts = {**provenance["files"], **provenance.get("json_files", {})}
            for name, checksum in artifacts.items():
                audio = (source / name).resolve()
                if (
                    not audio.is_relative_to(source)
                    or (
                        digest(json.loads(audio.read_text(encoding="utf-8")))
                        if audio.suffix == ".json"
                        else digest(audio.read_bytes())
                    )
                    != checksum
                ):
                    raise ValueError("Bundled narration checksum mismatch")
            for name in artifacts:
                destination = folder / name
                destination.parent.mkdir(parents=True, exist_ok=True)
                if destination.resolve() != (source / name).resolve():
                    shutil.copy2(source / name, destination)
            write_json(folder / "audio-provenance.json", provenance)
            return manifest
        except (OSError, KeyError, ValueError):
            continue
    return None


def save_provenance(folder, manifest, settings, content_signature):
    write_json(folder / "audio-manifest.json", manifest.model_dump())
    extra = folder / "audio-manifest-character.json"
    companion = (
        AudioManifest.model_validate_json(extra.read_text(encoding="utf-8"))
        if extra.exists()
        else AudioManifest(mode="demo", provider=PROVIDER, pages=[])
    )
    write_json(
        folder / "audio-provenance.json",
        {
            "provider": PROVIDER,
            "signature": content_signature,
            "manifest_sha256": digest(manifest.model_dump()),
            "files": {
                p.file: digest((folder / p.file).read_bytes()) for p in [*manifest.pages, *companion.pages]
            },
            "json_files": {
                name: digest(json.loads((folder / name).read_text(encoding="utf-8")))
                for name in ["audio-manifest-character.json", "character-voice.json"]
                if (folder / name).exists()
            },
            "settings": {k: v for k, v in settings.items() if k != "allow_network"},
            "source": "OpenAI Realtime narration of authored fixtures; runtime usage retained in the shared budget ledger",
            "timing": "Measured local Whisper word intervals; names mapped back to display text",
            "story": "Authored fixture, not model-generated",
            "note": "Authored story text with actual paid OpenAI narration; not evidence of image recognition or story generation",
        },
    )


class NeuralSynth:
    """One authorized OpenAI take, cached before local word alignment."""

    def __init__(self, settings, cache, log):
        import copy

        from .audio import Aligner, VoiceProvider
        from .config import budget_path, load_config
        from .storage import Budget

        self.settings, self.cache, self.log = settings, cache, log
        cache.mkdir(parents=True, exist_ok=True)
        self.config = copy.deepcopy(load_config())
        self.config["alignment"]["model"] = settings.get("alignment_model", "small")
        self.config["alignment"]["beam_size"] = settings.get("alignment_beam_size", 1)
        self.config["voice"].update(
            model=settings.get("model", "gpt-realtime-2.1-mini"),
            max_output_tokens=4096,
            reserve_per_call_usd=0.10,
        )
        self.config["max_retries"] = 2
        self.provider = VoiceProvider(
            self.config, log, Budget(budget_path(self.config, ROOT / "outputs"), self.config["max_cost_usd"])
        )
        self.aligner = Aligner(self.config["alignment"])
        self.aligner_lock = threading.Lock()

    def synthesize(self, text, voice, language, delivery=""):
        import wave
        from difflib import SequenceMatcher

        from .pronunciation import normalize
        from .providers import prompt

        key = digest(
            {
                "text": text,
                "voice": voice,
                "language": language,
                "delivery": delivery,
                "config": {k: v for k, v in self.config["voice"].items() if k != "delivery"},
                "prompt": prompt("voice", language=language),
            }
        )
        audio = self.cache / (key + ".wav")
        metadata_file = self.cache / (key + ".json")
        metadata = None
        if audio.exists() and metadata_file.exists():
            row = json.loads(metadata_file.read_text(encoding="utf-8"))
            if row.get("sha256") == digest(audio.read_bytes()):
                metadata = row
        if metadata is None:
            if not self.settings.get("allow_network", False):
                raise RuntimeError("This book needs prepared narration; use scripts/export_demo.py.")
            import copy

            from .audio import VoiceProvider

            request_config = copy.deepcopy(self.config)
            request_config["voice"]["delivery"] = delivery
            provider = VoiceProvider(request_config, self.log, self.provider.budget)
            metadata = provider.synthesize(text, language, voice, audio)
            transcript = metadata.get("transcript", "")
            if (
                transcript
                and SequenceMatcher(None, normalize(text), normalize(transcript), autojunk=False).ratio()
                < 0.96
            ):
                write_json(metadata_file, {**metadata, "rejected": "Transcript changed supplied text"})
                raise ValueError("Narration transcript changed the supplied story; audio retained for review")
            metadata["sha256"] = digest(audio.read_bytes())
            write_json(metadata_file, metadata)
        else:
            self.log.event("demo_narration", "cache_hit", voice=voice, language=language)
        alignment = self.cache / (key + "-" + digest(self.config["alignment"])[:10] + ".words.json")
        if alignment.exists():
            measured = json.loads(alignment.read_text(encoding="utf-8"))
        else:
            with self.aligner_lock:
                measured = self.aligner.measure(audio, language, text)
            write_json(alignment, measured)
        with wave.open(str(audio), "rb") as f:
            raw = f.readframes(f.getnframes())
        return raw, [{"text": w["word"], "start": w["start"], "end": w["end"]} for w in measured]


def voice_blocks(story, settings, language, companion=False):
    from .voice_cast import cast

    profiles = cast()["profiles"]
    result = []
    for page in story.pages:
        for segment in page.segments:
            actor = story.main_id if companion and segment.speaker == "narrator" else segment.speaker
            if actor == "narrator":
                voice, delivery = settings["voices"][language], ""
            elif actor == story.main_id and not companion:
                voice, delivery = settings["voices"][language], ""
            elif actor in profiles:
                voice, delivery = profiles[actor]["openai_voice"], profiles[actor]["delivery"]
            else:
                voice, delivery = (
                    settings["supporting_voices"][language],
                    "A friendly small forest animal, lively and clear. No animal sounds or extra words.",
                )
            if result and result[-1]["page"] == page.number and result[-1]["actor"] == actor:
                result[-1]["text"] += " " + segment.text
            else:
                result.append(
                    {
                        "page": page.number,
                        "actor": actor,
                        "voice": voice,
                        "delivery": delivery,
                        "text": segment.text,
                    }
                )
    return result


def build_neural_audio(stories, world, config, folder):
    bundled = copy_bundled(stories, world, config, folder)
    if bundled is not None:
        EventLog(folder / "events.jsonl", folder.name).event("demo_audio", "bundled_neural_reused")
        return bundled
    settings = config["demo_narration"]
    if not settings.get("allow_network", False):
        raise RuntimeError(
            "This fixture has no matching bundled neural narration. Prepare it with scripts/export_demo.py."
        )
    synth = NeuralSynth(
        settings, ROOT / "outputs/.cache/neural-demo", EventLog(folder / "events.jsonl", folder.name)
    )
    requests = {
        (prepare(block["text"], language, world).text, block["voice"], language, block["delivery"])
        for companion in (False, True)
        for language in config["audio_languages"]
        for block in voice_blocks(stories[language], settings, language, companion)
    }
    with ThreadPoolExecutor(max_workers=settings.get("prepare_workers", 3)) as executor:
        prepared = dict(
            zip(sorted(requests), executor.map(lambda args: synth.synthesize(*args), sorted(requests)))
        )

    def render_variant(companion):
        mode = "character" if companion else "narrator"
        manifest = AudioManifest(mode="demo", provider=PROVIDER, pages=[])
        for language in config["audio_languages"]:
            story = stories[language]
            blocks = voice_blocks(story, settings, language, companion)
            for page in story.pages:
                chunks, timings, texts, voices = [], [], [], []
                offset, index_offset, matched, total = 0.0, 0, 0.0, 0
                page_blocks = [b for b in blocks if b["page"] == page.number]
                for number, block in enumerate(page_blocks):
                    spoken = prepare(block["text"], language, world)
                    voice = block["voice"]
                    raw, boundaries = prepared[(spoken.text, voice, language, block["delivery"])]
                    block["timings"], coverage = map_measured_words(spoken, measured_words(boundaries))
                    block["coverage"] = coverage
                    # The normal reader retains the complete recording if a word
                    # cannot be aligned. Only measured words are highlighted.
                    if settings.get("alignment_required", False) and coverage < 0.8:
                        raise ValueError(
                            f"Measured narration coverage {coverage:.0%} below 80% on {language} page {page.number}"
                        )
                    duration = len(raw) / (24000 * 2)
                    if (
                        not max(0.25, len(spoken.tokens) * 0.1)
                        <= duration
                        <= max(12, len(spoken.tokens) * 3.5 + 5)
                    ):
                        raise ValueError("Implausible neural narration duration")
                    timings.extend(
                        {
                            **word,
                            "start": word["start"] + offset,
                            "end": word["end"] + offset,
                            "index": word["index"] + index_offset,
                        }
                        for word in block["timings"]
                    )
                    chunks.append(raw)
                    offset += duration
                    if number < len(page_blocks) - 1:
                        silence = b"\0\0" * int(24000 * settings["dialogue_pause_ms"] / 1000)
                        chunks.append(silence)
                        offset += len(silence) / 48000
                    matched += coverage * len(spoken.display_words)
                    total += len(spoken.display_words)
                    index_offset += len(spoken.display_words)
                    texts.append(spoken.text)
                    voices.append(voice + "#" + block["actor"])
                raw_page = b"".join(chunks)
                destination = (
                    folder / f"audio/{language}/page-{page.number:02}-{mode}-{digest(raw_page)[:10]}.wav"
                )
                write_wav(destination, raw_page)
                manifest.pages.append(
                    AudioPage(
                        page=page.number,
                        language=language,
                        text=page.text,
                        spoken_text=" ".join(texts),
                        file=destination.relative_to(folder).as_posix(),
                        duration=wav_duration(destination),
                        voices=voices,
                        words=[WordTiming(**w) for w in timings],
                        timing_source=TIMING,
                        alignment_coverage=matched / max(1, total),
                        valid=True,
                    )
                )
        return manifest

    manifest = render_variant(False)
    companion = render_variant(True)
    write_json(folder / "audio-manifest-character.json", companion.model_dump())
    from .voice_cast import cast

    write_json(
        folder / "character-voice.json",
        {
            "method": "native_openai_performance",
            "main_id": stories["en"].main_id,
            "source_manifest_hash": digest(manifest.model_dump()),
            "profiles_hash": digest(cast()),
            "profile": cast()["profiles"][stories["en"].main_id],
            "files": {p.file: digest((folder / p.file).read_bytes()) for p in companion.pages},
            "note": "Companion voice reads the narration. Fixed narrator remains in audio-manifest.json. No synthetic pitch conversion.",
        },
    )
    save_provenance(folder, manifest, settings, signature(stories, world, config))
    return manifest


def upgrade_demo_books(output, config):
    """Refresh old local fixture books from prepared assets, without network calls."""
    from .models import Story
    from .render import render_viewer

    for file in output.glob("*/result.json"):
        result = json.loads(file.read_text(encoding="utf-8"))
        if result.get("mode") != "demo" or result.get("status") != "complete":
            continue
        folder = file.parent
        current = json.loads((folder / "audio-manifest.json").read_text(encoding="utf-8"))
        stories = {
            lang: Story.model_validate_json((folder / name).read_text(encoding="utf-8"))
            for lang, name in result["story_files"].items()
        }
        from .config import world

        data = world()
        provenance = folder / "audio-provenance.json"
        if current["provider"] == PROVIDER and provenance.exists():
            previous = json.loads(provenance.read_text(encoding="utf-8"))
            if previous.get("signature") == signature(stories, data, config) and all(
                (folder / name).is_file() and digest((folder / name).read_bytes()) == checksum
                for name, checksum in previous.get("files", {}).items()
            ):
                continue
        manifest = copy_bundled(stories, data, config, folder)
        if manifest:
            write_json(folder / "audio-manifest.json", manifest.model_dump())
            render_viewer(
                folder, result, {k: v.model_dump() for k, v in stories.items()}, manifest.model_dump()
            )
