import base64
import json

import pytest

from firefly.audio import VoiceProvider, wav_duration
from firefly.config import load_config
from firefly.storage import Budget, EventLog


def provider(tmp_path, monkeypatch, raw):
    monkeypatch.setattr("firefly.config.paid_api_paused", lambda: False)
    monkeypatch.setenv("OPENAI_API_KEY", "test-secret")
    cfg = load_config()
    cfg["voice"]["speed"] = 1
    events = [
        {"type": "session.updated"},
        {"type": "response.output_audio.delta", "delta": base64.b64encode(raw).decode()},
        {"type": "response.output_audio_transcript.done", "transcript": "Hello friend."},
        {
            "type": "response.done",
            "response": {
                "status": "completed",
                "usage": {"input_tokens": 5, "output_token_details": {"audio_tokens": 10}},
            },
        },
    ]
    sent = []

    class Socket:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def send(self, value):
            sent.append(json.loads(value))

        def recv(self, **kwargs):
            return json.dumps(events.pop(0))

    monkeypatch.setattr("websockets.sync.client.connect", lambda *a, **kw: Socket())
    voice = VoiceProvider(cfg, EventLog(tmp_path / "log.jsonl", "test"), Budget(tmp_path / "budget.json", 4))
    return voice, sent


def test_realtime_pcm_contract_and_redaction(tmp_path, monkeypatch):
    voice, sent = provider(tmp_path, monkeypatch, b"\x00\x01" * 24000)
    dest = tmp_path / "audio.wav"
    result = voice.synthesize("Hello friend.", "en", "marin", dest)
    assert wav_duration(dest) == 1
    assert result["transcript"] == "Hello friend."
    assert [s["type"] for s in sent] == ["session.update", "conversation.item.create", "response.create"]
    assert "test-secret" not in (tmp_path / "log.jsonl").read_text(encoding="utf-8")


def test_empty_audio_rejected(tmp_path, monkeypatch):
    voice, _ = provider(tmp_path, monkeypatch, b"")
    with pytest.raises(ValueError, match="Empty"):
        voice.synthesize("Hello.", "en", "marin", tmp_path / "empty.wav")


def test_fixture_voices_have_real_events_in_four_locales():
    pytest.importorskip("espeakng_loader")
    from firefly.demo_audio import synthesize

    for lang, text in [
        ("en", "Hello friend."),
        ("vi", "Xin chào bạn."),
        ("fr-FR", "Bonjour mon ami."),
        ("es-ES", "Hola amigo."),
    ]:
        raw, rate, events = synthesize(text, lang, False)
        assert len(raw) > rate and events
        assert 0 <= events[0]["start"] < events[-1]["end"] <= len(raw) / (rate * 2) + 0.1


def test_core_main_and_narrator_keep_fixed_voice_companion_is_explicit(tmp_path):
    from firefly.audio import Aligner, build_audio, write_wav
    from firefly.config import world
    from firefly.demo import fixture_story

    cfg = load_config()
    cfg["audio_languages"] = ["en"]
    cfg["bonuses"]["word_timing"] = False
    data = world()
    story = fixture_story("bobo", "brown", "en", data)
    calls = []

    class Stub:
        config = cfg
        log = EventLog(tmp_path / "events.jsonl", "TEST ONLY")

        def synthesize(self, text, language, voice, destination):
            calls.append(voice)
            write_wav(destination, b"\x00\x01" * int(max(1, len(text.split()) * 0.2) * 24000))
            return {"provider": "TEST ONLY"}

    build_audio(
        {"en": story}, data, cfg, Stub(), tmp_path / "book", tmp_path / "cache", Aligner(cfg["alignment"])
    )
    assert set(calls) == {cfg["voice"]["voices"]["en"], cfg["voice"]["supporting_voices"]["en"]}
    calls.clear()
    build_audio(
        {"en": story},
        data,
        cfg,
        Stub(),
        tmp_path / "book",
        tmp_path / "cache",
        Aligner(cfg["alignment"]),
        companion=True,
    )
    assert "ash" in calls  # Optional character narration remains available separately.
