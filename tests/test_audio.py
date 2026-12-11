import base64
import json

import pytest

from firefly.audio import VoiceProvider, build_audio, wav_duration, write_wav
from firefly.config import load_config, world
from firefly.demo import fixture_story
from firefly.models import Segment
from firefly.storage import Budget, EventLog


def provider(tmp_path, monkeypatch, raw):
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


def test_page_context_recovers_measured_words_in_short_dialogue(tmp_path):
    config = load_config()
    config["audio_languages"] = ["en"]
    config["alignment"]["required"] = False
    data = world()
    story = fixture_story("mimi", "white", "en", data)
    story.pages = story.pages[:1]
    story.pages[0].segments = [
        Segment(id="p1s1", speaker="narrator", text="Hello."),
        Segment(id="p1s2", speaker="mimi", text="Goodbye."),
    ]

    class Voice:
        log = EventLog(tmp_path / "events.jsonl", "test")

        def synthesize(self, text, language, voice, path):
            write_wav(path, b"\x00\x01" * 24000)
            return {}

    class Alignment:
        def measure(self, path, language, text):
            if text == "Hello. Goodbye.":
                return [{"word": "Goodbye.", "start": 1.2, "end": 1.7}]
            if text == "Hello.":
                return [{"word": "Hello.", "start": 0.1, "end": 0.4}]
            return []

    page = build_audio({"en": story}, data, config, Voice(), tmp_path, tmp_path / "cache", Alignment()).pages[
        0
    ]
    assert page.alignment_coverage == 1
    assert page.timing_source == "whisper_segment_and_page"
    assert [(word.index, word.start, word.end) for word in page.words] == [(0, 0.1, 0.4), (1, 1.2, 1.7)]
