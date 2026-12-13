from __future__ import annotations

import base64
import json
import os
import subprocess
import threading
import time
import wave
from pathlib import Path
from urllib.parse import urlsplit
from xml.sax.saxutils import escape

import httpx

from .config import ROOT, key_for, openai_base_url, openai_realtime_url, require_paid_api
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


OPENAI_VOICE_PROVIDERS = {"openai_realtime", "openai_tts", "gateway_tts"}


def decode_to_pcm(data: bytes) -> bytes:
    """Any container ffmpeg reads (wav, mp3, ...) -> 24 kHz mono 16-bit PCM; empty bytes if undecodable."""
    import tempfile

    if not data:
        return b""
    with tempfile.TemporaryDirectory() as tmp:
        source = Path(tmp) / "speech.bin"
        source.write_bytes(data)
        done = subprocess.run(
            [ffmpeg_executable(), "-v", "error", "-i", str(source), "-ac", "1", "-ar", "24000", "-f", "s16le", "-"],
            capture_output=True,
        )
    return done.stdout if done.returncode == 0 else b""


class IncompleteSpeech(ProviderError):
    pass


def pcm_rms(raw: bytes) -> float:
    """Root mean square of 16-bit mono PCM; near zero means a silent file."""
    from array import array

    samples = array("h")
    samples.frombytes(raw[: len(raw) - len(raw) % 2])
    if not samples:
        return 0.0
    step = max(1, len(samples) // 48000)  # A sparse sample is enough to detect silence.
    picked = samples[::step]
    return (sum(v * v for v in picked) / len(picked)) ** 0.5


def transcript_similarity(expected: str, transcript: str) -> float:
    """Character-level similarity after removing case, accents and punctuation."""
    from difflib import SequenceMatcher

    from .pronunciation import normalize

    a, b = normalize(expected), normalize(transcript)
    return SequenceMatcher(None, a, b, autojunk=False).ratio() if a and b else 0.0


class VoiceProvider(HTTPProvider):
    def synthesize(self, text: str, language: str, voice: str, destination: Path) -> dict:
        cfg = self.config["voice"]
        if cfg["provider"] == "azure":
            metadata = self._azure(text, language, voice, destination)
        elif cfg["provider"] == "openai_realtime":
            metadata = self._realtime(text, language, voice, destination)
        elif cfg["provider"] == "openai_tts":
            metadata = self._speech(text, language, voice, destination)
        elif cfg["provider"] == "gateway_tts":
            metadata = self._gateway_tts(text, language, voice, destination)
        elif cfg["provider"] == "edge_tts":
            metadata = self._edge(text, language, voice, destination)
        else:
            raise ProviderError(f"Unknown voice provider {cfg['provider']}")
        # Edge applies the reading speed itself (its word boundaries then stay in step with the audio).
        if cfg["speed"] != 1 and cfg["provider"] != "edge_tts":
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
                        openai_realtime_url(cfg["model"]),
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
                    last_attempt = attempt + 1 == self.config["max_retries"]
                    if len(raw) < 2 or len(raw) % 2:
                        raise ValueError("Empty or invalid PCM audio")
                    if pcm_rms(bytes(raw)) < cfg.get("min_rms", 20):
                        self.log.event("tts_api", "silent_audio", language=language, attempt=attempt + 1)
                        raise IncompleteSpeech("TTS returned silent audio")
                    # A conversational voice model can add or drop words: compare what it said.
                    similarity = transcript_similarity(text, transcript) if transcript else None
                    verbatim = similarity is None or similarity >= cfg.get("min_transcript_similarity", 0.8)
                    if not verbatim:
                        self.log.event(
                            "tts_api",
                            "transcript_mismatch",
                            language=language,
                            attempt=attempt + 1,
                            similarity=round(similarity, 3),
                        )
                        if not last_attempt:
                            raise IncompleteSpeech("TTS transcript differs from the supplied text")
                    write_wav(destination, bytes(raw))
                    return {
                        "provider": "openai_realtime",
                        "model": cfg["model"],
                        "voice": voice,
                        "transcript": transcript,
                        "transcript_similarity": similarity,
                        "verbatim_check": "passed" if verbatim else "failed_after_retries",
                        "usage": usage,
                    }
            except InvalidStatus as exc:
                status = exc.response.status_code
                self.log.event("tts_api", "http", status=status, host=urlsplit(openai_realtime_url(cfg["model"])).hostname)
                if status in {400, 401, 403, 404}:
                    # Handshake refused before any audio: nothing billed, and retrying cannot fix a key/model.
                    self.budget.settle(receipt, 0)
                    raise ProviderError(
                        f"tts_api: realtime handshake HTTP {status} (check key, base URL and model access)"
                    ) from None
                self.log.event("tts_api", "retry", attempt=attempt + 1, language=language)
                if attempt + 1 == self.config["max_retries"]:
                    raise ProviderError("TTS transport retries exhausted") from None
                time.sleep(min(8, 2**attempt))
            except (TimeoutError, OSError, ConnectionClosed, IncompleteSpeech):
                self.log.event("tts_api", "retry", attempt=attempt + 1, language=language)
                if attempt + 1 == self.config["max_retries"]:
                    raise ProviderError("TTS transport retries exhausted") from None
                time.sleep(min(8, 2**attempt))
        raise AssertionError("unreachable")

    def _speech(self, text: str, language: str, voice: str, destination: Path) -> dict:
        """OpenAI-compatible /audio/speech (e.g. gpt-4o-mini-tts) for gateways without the Realtime API.

        Same narrator prompt and voices as the realtime path; the audio is normalised to 24 kHz mono PCM
        whatever container the gateway returns. A speech model reads the input text itself, so there is
        no transcript to compare (verbatim_check stays None); silence is still rejected and retried.
        """
        import tempfile

        key = key_for("openai")
        cfg = self.config["voice"]
        instruction = prompt("voice", language=language)
        if cfg.get("delivery"):
            instruction += "\nPerformance direction (do not read it aloud): " + cfg["delivery"]
        payload = {"model": cfg["model"], "voice": voice, "input": text, "response_format": "wav"}
        if cfg.get("instructions", True):
            payload["instructions"] = instruction
        words = max(1, len(text.split()))
        for attempt in range(self.config["max_retries"]):
            response, receipt = self.request(
                "POST",
                f"{openai_base_url()}/audio/speech",
                step="tts_api",
                reserve=cfg["reserve_per_call_usd"],
                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
                json=payload,
            )
            if "json" in response.headers.get("content-type", ""):
                self.budget.settle(receipt, 0)
                raise ProviderError("tts_api: the gateway returned JSON instead of audio; check the speech model")
            with tempfile.TemporaryDirectory() as tmp:
                source = Path(tmp) / "speech.bin"
                source.write_bytes(response.content)
                done = subprocess.run(
                    [ffmpeg_executable(), "-v", "error", "-i", str(source), "-ac", "1", "-ar", "24000",
                     "-f", "s16le", "-"],
                    capture_output=True,
                )
            raw = done.stdout if done.returncode == 0 else b""
            seconds = len(raw) / (24000 * 2)
            # Speech responses carry no usage: estimate from the configured per-minute output price.
            cost = (len(text) / 4 * cfg.get("text_input_per_million", 0) / 1e6
                    + seconds / 60 * cfg.get("usd_per_minute", 0.015)) if raw else 0
            self.budget.settle(receipt, cost)
            if len(raw) < 2:
                raise ProviderError("tts_api: response was not decodable audio")
            if pcm_rms(raw) < cfg.get("min_rms", 20) or seconds < min(0.3, words * 0.1):
                self.log.event("tts_api", "silent_audio", language=language, attempt=attempt + 1)
                if attempt + 1 == self.config["max_retries"]:
                    raise ProviderError("tts_api: speech stayed silent after retries")
                continue
            write_wav(destination, raw)
            return {"provider": "openai_tts", "model": cfg["model"], "voice": voice, "transcript": None,
                    "transcript_similarity": None, "verbatim_check": None,
                    "usage": {"characters": len(text), "seconds": round(seconds, 2)}}
        raise AssertionError("unreachable")

    def _gateway_tts(self, text: str, language: str, voice: str, destination: Path) -> dict:
        """A gateway's own speech routes (ShopAIKey: /tts/openai/speech, /tts/google/generations).

        They answer with JSON holding a link to the stored audio, not audio bytes. Voices are mapped
        through voice.voice_map (e.g. marin -> nova) because these routes offer a different voice set;
        each character keeps a distinct voice. Silence is rejected and retried, as on the other paths.
        """
        cfg = self.config["voice"]
        key = key_for("openai")
        root = openai_base_url().removesuffix("/v1")
        route = cfg.get("route", "openai")
        spoken = (cfg.get("voice_maps", {}).get(route) or cfg.get("voice_map", {})).get(voice, voice)
        if route == "google":
            url, payload = f"{root}/tts/google/generations", {"text": text, "model": cfg["model"], "voice": spoken}
        else:
            url = f"{root}/tts/openai/speech"
            payload = {"input": text, "model": cfg["model"], "voice": spoken, "response_format": "wav"}
            if cfg.get("instructions"):
                payload["instructions"] = prompt("voice", language=language)
        words = max(1, len(text.split()))
        for attempt in range(self.config["max_retries"]):
            response, receipt = self.request(
                "POST", url, step="tts_api", reserve=cfg["reserve_per_call_usd"],
                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"}, json=payload,
            )
            try:
                link = str(response.json().get("url", ""))
            except ValueError:
                link = ""
            if not link.startswith("https://"):
                self.budget.settle(receipt, 0)
                raise ProviderError("tts_api: the gateway did not return an audio link")
            # The stored file is public by link; fetch it without our API key.
            with httpx.Client(timeout=self.config["timeout_seconds"], follow_redirects=True) as client:
                fetched = client.get(link)
            raw = decode_to_pcm(fetched.content) if not fetched.is_error else b""
            seconds = len(raw) / (24000 * 2)
            cost = (len(text) * cfg.get("usd_per_million_chars", 0) / 1e6
                    + seconds / 60 * cfg.get("usd_per_minute", 0)) if raw else 0
            self.budget.settle(receipt, cost)
            if len(raw) < 2:
                raise ProviderError(f"tts_api: audio link was not decodable audio (HTTP {fetched.status_code})")
            if pcm_rms(raw) < cfg.get("min_rms", 20) or seconds < min(0.3, words * 0.1):
                self.log.event("tts_api", "silent_audio", language=language, attempt=attempt + 1)
                if attempt + 1 == self.config["max_retries"]:
                    raise ProviderError("tts_api: speech stayed silent after retries")
                continue
            write_wav(destination, raw)
            return {"provider": "gateway_tts", "route": cfg.get("route", "openai"), "model": cfg["model"],
                    "voice": spoken, "requested_voice": voice, "transcript": None, "transcript_similarity": None,
                    "verbatim_check": None, "usage": {"characters": len(text), "seconds": round(seconds, 2)}}
        raise AssertionError("unreachable")

    def _edge(self, text: str, language: str, voice: str, destination: Path) -> dict:
        """Microsoft Edge neural voices through the edge-tts package: free, no key, no paid ledger entry.

        The engine reports a WordBoundary event (offset and duration in 100 ns ticks) for every word it
        speaks; those measured times are kept in the metadata and become the page word timing. The rate
        comes from voice.speed (0.85 -> "-15%"), so the boundaries match the saved audio exactly.
        """
        import asyncio

        try:
            import edge_tts
        except ImportError:
            raise RuntimeError("Install the free voice: pip install edge-tts (listed in requirements.lock)") from None
        cfg = self.config["voice"]
        rate = f"{round((cfg['speed'] - 1) * 100):+d}%"
        pitch = cfg.get("pitch", {}).get(language, "+0Hz") if isinstance(cfg.get("pitch"), dict) else "+0Hz"
        words_expected = max(1, len(text.split()))

        async def collect() -> tuple[bytes, list[dict]]:
            try:
                talk = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
            except TypeError:  # edge-tts < 7 always reports word boundaries and has no boundary argument.
                talk = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
            audio, words = bytearray(), []
            async for chunk in talk.stream():
                if chunk["type"] == "audio":
                    audio.extend(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    start, end = chunk["offset"] / 1e7, (chunk["offset"] + chunk["duration"]) / 1e7
                    words.append({"word": chunk["text"], "start": round(start, 3), "end": round(end, 3)})
            return bytes(audio), words

        last_error = ""
        # The free service refuses bursts for a minute or two: wait longer each time instead of failing the book.
        waits = list(self.config.get("edge_retry_seconds") or [])
        attempts = len(waits) + 1 if waits else self.config["max_retries"]
        waits = waits or [min(8, 2**i) for i in range(attempts)]
        for attempt in range(attempts):
            try:
                with self.log.span("tts_api", attempt=attempt + 1, provider="edge_tts", voice=voice,
                                   language=language, characters=len(text)):
                    encoded, words = asyncio.run(collect())
                    raw = decode_to_pcm(encoded)
                    seconds = len(raw) / (24000 * 2)
                    if len(raw) < 2 or pcm_rms(raw) < cfg.get("min_rms", 20) or seconds < min(0.3, words_expected * 0.1):
                        raise ProviderError("tts_api: edge voice returned empty or silent audio")
            except Exception as exc:  # Network drops, service refusals and silence are all retried.
                last_error = f"{type(exc).__name__}: {str(exc)[:200]}"
                self.log.event("tts_api", "retry", attempt=attempt + 1, outcome="free_provider", error=last_error)
                if attempt + 1 == attempts:
                    raise ProviderError(f"tts_api: edge voice failed after {attempt + 1} attempts ({last_error})") from None
                time.sleep(waits[min(attempt, len(waits) - 1)])
                continue
            write_wav(destination, raw)
            return {"provider": "edge_tts", "model": "edge-neural", "voice": voice, "rate": rate,
                    "transcript": None, "transcript_similarity": None, "verbatim_check": None,
                    "words": words, "timing_source": "tts_word_boundary",
                    "usage": {"characters": len(text), "seconds": round(seconds, 2)}}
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
        if self.config["provider"] == "tts_events":
            # Word boundaries the speech engine reported while making this exact clip (saved next to it).
            metadata = path.with_suffix(".json")
            if not metadata.exists():
                raise ValueError("No engine word boundaries saved for this audio file")
            words = json.loads(metadata.read_text(encoding="utf-8")).get("words")
            if not words:
                raise ValueError("The speech engine reported no word boundaries")
            return words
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


_SEGMENT_LOCKS: dict[str, threading.Lock] = {}
_SEGMENT_GUARD = threading.Lock()


def segment_lock(key: str) -> threading.Lock:
    with _SEGMENT_GUARD:
        return _SEGMENT_LOCKS.setdefault(key, threading.Lock())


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
    native_cast = voice_cfg["provider"] in OPENAI_VOICE_PROVIDERS and config["bonuses"]["character_voices"]
    def make_page(language, story, page) -> AudioPage:
        chunks, timings, spoken_parts, voices, similarities = [], [], [], [], []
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
            with segment_lock(cache_key):  # A line repeated on two pages is synthesized once.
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
            low, high = plausible_duration(count, voice_cfg)
            if not low <= duration <= high:
                raise ValueError(
                    f"Implausible speech duration {duration:.1f}s for {count} words "
                    f"(expected {low:.1f}-{high:.1f}s): {language}, page {page.number}, segment {segment.id}"
                )
            with wave.open(str(cached), "rb") as f:
                if f.getframerate() != 24000:
                    raise ValueError("Expected 24kHz audio")
                frames = f.readframes(f.getnframes())
            if pcm_rms(frames) < voice_cfg.get("min_rms", 20):
                raise ValueError(f"Silent speech file: {language}, page {page.number}, segment {segment.id}")
            chunks.append(frames)
            similarities.append(
                json.loads(metadata_file.read_text(encoding="utf-8")).get("transcript_similarity")
            )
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
        if timed and alignment_config.get("provider") == "tts_events":
            timing_source = "tts_word_boundary"
        elif timed:
            timing_source = "whisper_segment_and_page" if recovered else "whisper_measured"
        return (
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
                transcript_similarity=min(
                    (v for v in similarities if v is not None), default=None
                ),
                valid=True,
            )
        )

    jobs = [(language, stories[language], page) for language in config["audio_languages"]
            for page in stories[language].pages]
    # Pages are independent: a few at a time cut a book's narration from minutes to about a minute.
    # Whisper alignment stays sequential (one model in memory); measured engine timings are thread-safe.
    workers = max(1, int(config.get("audio_concurrency", 1)))
    if alignment_config.get("provider") not in {"tts_events", "none"} and config["bonuses"]["word_timing"]:
        workers = 1
    if workers == 1:
        out.pages.extend(make_page(*job) for job in jobs)
    else:
        from concurrent.futures import ThreadPoolExecutor

        with ThreadPoolExecutor(max_workers=workers) as pool:
            out.pages.extend(pool.map(lambda job: make_page(*job), jobs))
    return out


def plausible_duration(words: int, voice_cfg: dict) -> tuple[float, float]:
    """Seconds a page segment may take at a child-friendly pace.

    The words-per-minute window is wide enough for Vietnamese syllables and a slowed voice, but
    rejects a truncated reading or a voice that keeps talking far beyond the supplied text.
    """
    fastest = voice_cfg.get("max_wpm", 330)
    slowest = voice_cfg.get("min_wpm", 50)
    return max(0.3, words * 60 / fastest), words * 60 / slowest + 2.0
