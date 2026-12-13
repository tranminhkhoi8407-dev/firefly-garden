"""Free Edge neural voice: speed, retries, logging, engine word boundaries and the gateway profile."""

import io
import json
import math
import sys
import types
import wave

import pytest

from firefly.audio import Aligner, VoiceProvider, build_audio, wav_duration, write_wav
from firefly.config import ROOT, load_config, world
from firefly.storage import Budget, EventLog


def wav_bytes(seconds=1.0, amplitude=3000):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(24000)
        f.writeframes(b"".join(int(amplitude * math.sin(i / 8)).to_bytes(2, "little", signed=True)
                               for i in range(int(24000 * seconds))))
    return buf.getvalue()


@pytest.fixture
def fake_edge(monkeypatch):
    created, failures = [], [ConnectionError("dropped")]

    class Communicate:
        def __init__(self, text, voice, rate="+0%", pitch="+0Hz", boundary="SentenceBoundary"):
            created.append({"text": text, "voice": voice, "rate": rate, "boundary": boundary})

        async def stream(self):
            if failures:
                raise failures.pop(0)
            yield {"type": "audio", "data": wav_bytes(1.2)}
            yield {"type": "WordBoundary", "offset": 1_000_000, "duration": 4_000_000, "text": "Chào"}
            yield {"type": "WordBoundary", "offset": 6_000_000, "duration": 3_000_000, "text": "bé"}

    monkeypatch.setitem(sys.modules, "edge_tts", types.SimpleNamespace(Communicate=Communicate))
    monkeypatch.setattr("firefly.audio.time.sleep", lambda s: None)
    return created


def gateway_config(monkeypatch):
    monkeypatch.setenv("FIREFLY_MODELS", "config/models/shopaikey.json")
    return load_config(ROOT / "config/submission-lite.json")


def test_edge_voice_speed_retry_words_and_log(fake_edge, monkeypatch, tmp_path):
    config = gateway_config(monkeypatch)
    log_file = tmp_path / "events.jsonl"
    budget = Budget(tmp_path / "budget.json", 4)
    dest = tmp_path / "page.wav"
    meta = VoiceProvider(config, EventLog(log_file, "test"), budget).synthesize(
        "Chào bé", "vi", "vi-VN-HoaiMyNeural", dest
    )
    assert fake_edge[-1] == {"text": "Chào bé", "voice": "vi-VN-HoaiMyNeural", "rate": "-15%",
                             "boundary": "WordBoundary"}
    assert len(fake_edge) == 2  # One dropped connection, retried once.
    assert abs(wav_duration(dest) - 1.2) < 0.05  # Speed comes from the engine, not a second atempo pass.
    assert meta["words"] == [{"word": "Chào", "start": 0.1, "end": 0.5}, {"word": "bé", "start": 0.6, "end": 0.9}]
    assert meta["timing_source"] == "tts_word_boundary" and meta["duration"] == wav_duration(dest)
    events = [json.loads(line) for line in log_file.read_text(encoding="utf-8").splitlines()]
    kinds = [(e["step"], e["event"]) for e in events]
    assert ("tts_api", "start") in kinds and ("tts_api", "end") in kinds and ("tts_api", "retry") in kinds
    assert all("duration_seconds" in e for e in events if e["event"] in {"end", "error"})
    assert not budget.path.exists()  # Free voice: nothing is reserved in the paid ledger.


def test_edge_voice_gives_up_with_a_clear_error(fake_edge, monkeypatch, tmp_path):
    config = gateway_config(monkeypatch)
    config["max_retries"], config["edge_retry_seconds"] = 1, []
    with pytest.raises(Exception, match="edge voice failed after 1 attempts"):
        VoiceProvider(config, EventLog(tmp_path / "e.jsonl", "t"), Budget(tmp_path / "b.json", 4)).synthesize(
            "Hi", "en", "en-US-AnaNeural", tmp_path / "x.wav"
        )


def test_engine_word_boundaries_time_every_page_word(monkeypatch, tmp_path):
    from firefly.demo import fixture_story

    config = gateway_config(monkeypatch)
    config["audio_languages"] = ["en", "vi"]
    data = world()
    stories = {lang: fixture_story("bobo", "brown", lang, data) for lang in ["en", "vi"]}
    voices = []

    class Stub:
        log = EventLog(tmp_path / "events.jsonl", "TEST ONLY")

        def synthesize(self, text, language, voice, destination):
            voices.append((language, voice))
            words = text.split()
            write_wav(destination, b"\x10\x27\xf0\xd8" * int(len(words) * 0.4 * 12000))
            return {"provider": "TEST ONLY", "words": [
                {"word": w, "start": i * 0.4, "end": i * 0.4 + 0.35} for i, w in enumerate(words)]}

    Stub.config = config
    manifest = build_audio(stories, data, config, Stub(), tmp_path / "book", tmp_path / "cache",
                           Aligner(config["alignment"]))
    assert manifest.pages and all(p.timing_source == "tts_word_boundary" for p in manifest.pages)
    for page in manifest.pages:
        expected = {i for i, w in enumerate(page.text.split()) if any(c.isalnum() for c in w)}
        assert {w.index for w in page.words} == expected  # The reader's own words, never respellings.
        assert all(0 <= w.start < w.end <= page.duration for w in page.words)
    for lang in ["en", "vi"]:
        used = {v for language, v in voices if language == lang}
        assert used == {config["voice"]["voices"][lang], config["voice"]["supporting_voices"][lang]}


def test_gateway_profile_voice_rules(monkeypatch):
    from firefly import preflight

    config = gateway_config(monkeypatch)
    voice = config["voice"]
    assert voice["provider"] == "edge_tts" and voice["speed"] < 1
    assert set(config["audio_languages"]) == {"en", "vi", "fr-FR", "es-ES"}
    assert config["bonuses"]["word_timing"] and config["bonuses"]["all_language_audio"]
    for lang in config["audio_languages"]:
        assert voice["voices"][lang] != voice["supporting_voices"][lang]
        assert voice["voices"][lang].startswith(lang if "-" in lang else {"en": "en-US", "vi": "vi-VN"}[lang])
    assert "voice" not in preflight.configured_models(config)  # Not an OpenAI-protocol model.
    assert not any("alignment extra" in e for e in preflight.preflight(config)["errors"])
