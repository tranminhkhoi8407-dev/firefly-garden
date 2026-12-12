from __future__ import annotations

import base64
import json
import os
import subprocess
import time
import wave
from pathlib import Path
from xml.sax.saxutils import escape

from .config import ROOT, key_for, require_paid_api
from .media import ffmpeg_executable
from .models import AudioManifest, AudioPage, Story, WordTiming
from .pronunciation import map_measured_words, prepare
from .providers import HTTPProvider, ProviderError, prompt
from .storage import digest, write_json


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as f:
        if f.getnframes() == 0 or f.getsampwidth() != 2 or f.getnchannels() != 1:
            raise ValueError("Audio must be nonempty mono PCM16 WAV")
        return f.getnframes() / f.getframerate()


def write_wav(path: Path, raw: bytes, sample_rate: int = 24000):
    if len(raw) < 2 or len(raw) % 2:
        raise ValueError("Empty or invalid PCM audio")
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(sample_rate)
        f.writeframes(raw)


class IncompleteSpeech(ProviderError):
    pass


class VoiceProvider(HTTPProvider):
    def synthesize(self, text: str, language: str, voice: str, destination: Path) -> dict:
        cfg = self.config["voice"]
        if cfg["provider"] == "azure":
            metadata = self._azure(text, language, voice, destination)
        elif cfg["provider"] == "openai_realtime":
            metadata = self._realtime(text, language, voice, destination)
        else:
            raise ProviderError(f"Unknown voice provider {cfg['provider']}")
        if cfg["speed"] != 1:
            if not ffmpeg_executable():
                raise RuntimeError("ffmpeg required for controlled reading speed")
            temp = destination.with_name(destination.stem + "-speed.wav")
            subprocess.run(
                [
                    ffmpeg_executable(),
                    "-v",
                    "error",
                    "-y",
                    "-i",
                    str(destination),
                    "-filter:a",
                    f"atempo={cfg['speed']}",
                    "-ac",
                    "1",
                    "-ar",
                    "24000",
                    str(temp),
                ],
                check=True,
                capture_output=True,
            )
            temp.replace(destination)
        metadata["duration"] = wav_duration(destination)
        return metadata

    def _realtime(self, text: str, language: str, voice: str, destination: Path) -> dict:
        from websockets.exceptions import ConnectionClosed, InvalidStatus
        from websockets.sync.client import connect

        key = key_for("openai")
        cfg = self.config["voice"]
        instruction = prompt("voice", language=language)
        if cfg.get("delivery"):
            instruction += "\nPerformance direction (do not read it aloud): " + cfg["delivery"]
        for attempt in range(self.config["max_retries"]):
            require_paid_api()
            receipt = self.budget.reserve(cfg["reserve_per_call_usd"], f"tts_{language}")
            try:
                with self.log.span("tts_api", language=language, voice=voice, attempt=attempt + 1):
                    with connect(
                        "wss://api.openai.com/v1/realtime?model=" + cfg["model"],
                        additional_headers={"Authorization": f"Bearer {key}"},
                        open_timeout=30,
                        max_size=8 * 1024 * 1024,
                    ) as ws:
                        ws.send(
                            json.dumps(
                                {
                                    "type": "session.update",
                                    "session": {
                                        "type": "realtime",
                                        "model": cfg["model"],
                                        "instructions": instruction,
                                        "output_modalities": ["audio"],
                                        "audio": {
                                            "input": {"turn_detection": None},
                                            "output": {
                                                "voice": voice,
                                                "format": {"type": "audio/pcm", "rate": 24000},
                                            },
                                        },
                                    },
                                }
                            )
                        )
                        deadline = time.monotonic() + self.config["timeout_seconds"]
                        while True:
                            event = json.loads(ws.recv(timeout=max(0.1, deadline - time.monotonic())))
                            if event["type"] == "error":
                                raise ProviderError(
                                    "Realtime session rejected configuration; check current model/voice access"
                                )
                            if event["type"] == "session.updated":
                                break
                        ws.send(
                            json.dumps(
                                {
                                    "type": "conversation.item.create",
                                    "item": {
                                        "type": "message",
                                        "role": "user",
                                        "content": [{"type": "input_text", "text": text}],
                                    },
                                }
                            )
                        )
                        ws.send(
                            json.dumps(
                                {
                                    "type": "response.create",
                                    "response": {
                                        "output_modalities": ["audio"],
                                        "max_output_tokens": cfg["max_output_tokens"],
                                    },
                                }
                            )
                        )
                        raw, transcript, usage = bytearray(), "", {}
                        while time.monotonic() < deadline:
                            event = json.loads(ws.recv(timeout=max(0.1, deadline - time.monotonic())))
                            if event["type"] == "response.output_audio.delta":
                                raw.extend(base64.b64decode(event["delta"]))
                                if len(raw) > 24000 * 2 * 120:
                                    raise ProviderError("TTS exceeded 120-second segment limit")
                            elif event["type"] == "response.output_audio_transcript.done":
                                transcript = event.get("transcript", "")
                            elif event["type"] == "error":
                                raise ProviderError(
                                    "Realtime speech request failed; inspect provider dashboard"
                                )
                            elif event["type"] == "response.done":
                                response = event.get("response", {})
                                usage = response.get("usage", {})
                                details = usage.get("output_token_details", {})
                                cost = (
                                    (
                                        usage.get("input_tokens", 0) * cfg["text_input_per_million"]
                                        + details.get("audio_tokens", 0) * cfg["audio_output_per_million"]
                                        + details.get("text_tokens", 0) * cfg["text_output_per_million"]
                                    )
                                    / 1e6
                                    if usage
                                    else None
                                )
                                self.budget.settle(receipt, cost, usage)
                                if response.get("status") != "completed":
                                    reason = (response.get("status_details") or {}).get("reason")
                                    self.log.event(
                                        "tts_api",
                                        "incomplete",
                                        language=language,
                                        reason=reason
                                        if reason in {"max_output_tokens", "content_filter"}
                                        else "other",
                                        pcm_bytes=len(raw),
                                    )
                                    if response.get("status") == "incomplete" and reason != "content_filter":
                                        raise IncompleteSpeech("TTS response ended before completion")
                                    raise ProviderError("TTS response incomplete; output is not accepted")
                                break
                        else:
                            raise TimeoutError("TTS deadline")
                    write_wav(destination, bytes(raw))
                    return {
                        "provider": "openai_realtime",
                        "model": cfg["model"],
                        "voice": voice,
                        "transcript": transcript,
                        "usage": usage,
                    }
            except (TimeoutError, OSError, ConnectionClosed, InvalidStatus, IncompleteSpeech):
                self.log.event("tts_api", "retry", attempt=attempt + 1, language=language)
                if attempt + 1 == self.config["max_retries"]:
                    raise ProviderError("TTS transport retries exhausted") from None
                time.sleep(min(8, 2**attempt))
        raise AssertionError("unreachable")

    def _azure(self, text: str, language: str, voice: str, destination: Path) -> dict:
        region = os.getenv("AZURE_SPEECH_REGION", "")
        if not region or not all(c.isalnum() or c == "-" for c in region):
            raise ProviderError("Set AZURE_SPEECH_REGION for Azure adapter")
        locale = {"en": "en-US", "vi": "vi-VN"}.get(language, language)
        ssml = f'<speak version="1.0" xml:lang="{locale}"><voice name="{escape(voice)}">{escape(text)}</voice></speak>'
        response, _ = self.request(
            "POST",
            f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1",
            step="tts_api",
            reserve=0,
            headers={
                "Ocp-Apim-Subscription-Key": key_for("azure"),
                "Content-Type": "application/ssml+xml",
                "X-Microsoft-OutputFormat": "riff-24khz-16bit-mono-pcm",
            },
            content=ssml.encode(),
        )
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(response.content)
        return {
            "provider": "azure",
            "voice": voice,
            "cost_note": "Azure charges are external to OpenAI ledger",
        }


class Aligner:
    def __init__(self, config: dict):
        self.config = config
        self.model = None

    def prepare(self):
        os.environ.setdefault("HF_HOME", str(ROOT / "outputs/.cache/huggingface"))
        try:
            from faster_whisper import WhisperModel
        except ImportError:
            raise RuntimeError("Install alignment extra: pip install -e '.[alignment]'") from None
        if self.model is None:
            self.model = WhisperModel(
                self.config["model"],
                device=self.config["device"],
                compute_type="int8",
                cpu_threads=self.config.get("cpu_threads", 4),
                download_root=str((ROOT / self.config.get("cache_dir", "outputs/.cache/whisper")).resolve()),
            )
        return self.model

    def measure(self, path: Path, language: str, expected_text: str | None = None) -> list[dict]:
        if self.config["provider"] != "whisper":
            return []
        self.prepare()
        import numpy as np

        # Whisper expects 16 kHz samples. Use our controlled ffmpeg decoder:
        # newer PyAV releases can remove keyword arguments used by Whisper's
        # internal decoder even when its dependency range still accepts them.
        decoded = subprocess.run(
            [
                ffmpeg_executable(),
                "-v",
                "error",
                "-i",
                str(path),
                "-f",
                "f32le",
                "-ac",
                "1",
                "-ar",
                "16000",
                "-",
            ],
            check=True,
            capture_output=True,
        )
        samples = np.frombuffer(decoded.stdout, dtype="<f4")
        if not samples.size:
            raise ValueError("Alignment input decoded to empty audio")
        segments, _ = self.model.transcribe(
            samples,
            language=language.split("-")[0],
            word_timestamps=True,
            beam_size=self.config.get("beam_size", 5),
            vad_filter=False,
            initial_prompt=expected_text,
            condition_on_previous_text=False,
        )
        return [
            {"word": word.word.strip(), "start": word.start, "end": word.end}
            for s in segments
            for word in (s.words or [])
        ]


def build_audio(
    stories: dict[str, Story],
    world: dict,
    config: dict,
    voice_provider: VoiceProvider,
    folder: Path,
    cache: Path,
    aligner: Aligner,
    companion: bool = False,
) -> AudioManifest:
    import copy

    from .voice_cast import cast

    cache.mkdir(parents=True, exist_ok=True)
    out = AudioManifest(mode="live", provider=config["voice"]["provider"], pages=[])
    voice_cfg = config["voice"]
    alignment_config = config["alignment"]
    segment_alignment_key = digest({k: v for k, v in alignment_config.items() if k != "fallback_model"})[:12]
    page_aligners = [aligner]
    if fallback_model := alignment_config.get("fallback_model"):
        page_aligners.append(Aligner({**alignment_config, "model": fallback_model}))
    native_cast = voice_cfg["provider"] == "openai_realtime" and config["bonuses"]["character_voices"]
    for language in config["audio_languages"]:
        story = stories[language]
        for page in story.pages:
            chunks, timings, spoken_parts, voices = [], [], [], []
            offset, index_offset = 0.0, 0
            segment_windows = {}
            for segment in page.segments:
                spoken = prepare(segment.text, language, world)
                voice = (
                    voice_cfg["supporting_voices"][language]
                    if config["bonuses"]["character_voices"] and segment.speaker == story.supporting_id
                    else voice_cfg["voices"][language]
                )
                delivery = ""
                if native_cast and companion and segment.speaker in {story.main_id, "narrator"}:
                    profile = cast()["profiles"][story.main_id]
                    voice, delivery = profile["openai_voice"], profile["delivery"]
                voices.append(voice)
                cache_key = digest(
                    {
                        "spoken": spoken.text,
                        "language": language,
                        "voice": voice,
                        "delivery": delivery,
                        "config": voice_cfg,
                        "prompt": prompt("voice", language=language),
                        "pronunciation_version": world["version"],
                    }
                )
                cached = cache / (cache_key + ".wav")
                metadata_file = cache / (cache_key + ".json")
                if (
                    not cached.exists()
                    or not metadata_file.exists()
                    or digest(cached.read_bytes())
                    != json.loads(metadata_file.read_text(encoding="utf-8")).get("sha256")
                ):
                    performer = copy.copy(voice_provider)
                    performer.config = copy.deepcopy(config)
                    performer.config["voice"]["delivery"] = delivery
                    metadata = performer.synthesize(spoken.text, language, voice, cached)
                    write_json(metadata_file, {**metadata, "sha256": digest(cached.read_bytes())})
                else:
                    voice_provider.log.event(
                        "tts_cache", "hit", language=language, page=page.number, segment=segment.id
                    )
                duration = wav_duration(cached)
                count = len(spoken.tokens)
                if not max(0.25, count * 0.12) <= duration <= max(12, count * 3.5 + 5):
                    raise ValueError(
                        f"Implausible speech duration: {language}, page {page.number}, segment {segment.id}"
                    )
                with wave.open(str(cached), "rb") as f:
                    if f.getframerate() != 24000:
                        raise ValueError("Expected 24kHz audio")
                    chunks.append(f.readframes(f.getnframes()))
                if config["bonuses"]["word_timing"]:
                    alignment_file = cache / (cache_key + "-" + segment_alignment_key + "-alignment.json")
                    try:
                        if alignment_file.exists():
                            measured = json.loads(alignment_file.read_text(encoding="utf-8"))
                        else:
                            measured = aligner.measure(cached, language, spoken.text)
                            write_json(alignment_file, measured)
                        mapped, coverage = map_measured_words(spoken, measured, offset, index_offset)
                        timings.extend(mapped)
                    except Exception:
                        if config["alignment"]["required"]:
                            raise
                        coverage = 0.0
                        voice_provider.log.event(
                            "alignment", "unavailable", language=language, page=page.number
                        )
                    if config["alignment"]["required"] and coverage < 0.8:
                        raise ValueError(
                            f"Measured word alignment coverage {coverage:.0%} below 80% on {language} page {page.number}"
                        )
                    for index in range(index_offset, index_offset + len(spoken.display_words)):
                        segment_windows[index] = (offset, offset + duration)
                offset += duration
                index_offset += len(spoken.display_words)
                spoken_parts.append(spoken.text)
            suffix = "-character" if companion else ""
            destination = folder / f"audio/{language}/page-{page.number:02}{suffix}.wav"
            write_wav(destination, b"".join(chunks))
            duration = wav_duration(destination)
            expected = {i for i, word in enumerate(page.text.split()) if any(char.isalnum() for char in word)}
            timed = {row["index"]: row for row in timings if 0 <= row["start"] < row["end"] <= duration}
            recovered = False
            if config["bonuses"]["word_timing"] and expected - timed.keys():
                # A short dialogue can confuse the decoder in isolation. Use the actual
                # page waveform for context and keep existing segment-level intervals.
                spoken_page = prepare(page.text, language, world)
                for page_aligner in page_aligners:
                    if not (expected - timed.keys()):
                        break
                    try:
                        page_measured = page_aligner.measure(destination, language, spoken_page.text)
                        page_words, _ = map_measured_words(spoken_page, page_measured)
                    except Exception:
                        voice_provider.log.event(
                            "alignment", "page_unavailable", language=language, page=page.number
                        )
                        continue
                    for row in page_words:
                        index = row["index"]
                        if index in timed or index not in expected:
                            continue
                        left, right = segment_windows[index]
                        if left - 0.15 <= row["start"] < row["end"] <= min(right + 0.15, duration):
                            timed[index] = row
                            recovered = True
            coverage = len(expected & timed.keys()) / max(1, len(expected))
            timing_source = "unavailable"
            if timed:
                timing_source = "whisper_segment_and_page" if recovered else "whisper_measured"
            out.pages.append(
                AudioPage(
                    page=page.number,
                    language=language,
                    text=page.text,
                    spoken_text=" ".join(spoken_parts),
                    file=destination.relative_to(folder).as_posix(),
                    duration=duration,
                    voices=voices,
                    words=[WordTiming(**timed[i]) for i in sorted(timed)],
                    timing_source=timing_source,
                    alignment_coverage=coverage,
                    valid=True,
                )
            )
    return out
