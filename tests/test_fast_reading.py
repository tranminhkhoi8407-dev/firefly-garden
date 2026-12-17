"""Fast first book contracts with fake providers: not live speed or quality evidence."""

import json
import sys
import threading
import types

from PIL import Image

from firefly.audio import Aligner, VoiceProvider, build_audio, write_wav
from firefly.config import ROOT, load_config, world
from firefly.demo import fixture_story
from firefly.models import Appearance, AudioManifest, CharacterCheck, Scan
from firefly.pipeline import run_photo
from firefly.storage import Budget, EventLog


def test_child_language_opens_as_a_partial_book_before_the_other_languages(tmp_path, monkeypatch):
    config = load_config(ROOT / "config/journey.json")
    assert config["early_reading"] and not config["bonuses"]["illustrations"]
    monkeypatch.setenv("FIREFLY_BUDGET_LEDGER", str(tmp_path / "ledger.json"))
    config["bonuses"].update(translation_review=False, back_translation=False, animation=False)
    photo = tmp_path / "dog.png"
    Image.new("RGB", (32, 32), "brown").save(photo)
    monkeypatch.setattr(
        "firefly.scan.scan_yolo",
        lambda *a: Scan(species="dog", color="brown", confidence=0.9, reason="TEST", ambiguous_color=False, bbox=[]),
    )

    def text(self, instruction, kind, step, images=None):
        if kind is Appearance:
            return Appearance(species="dog", dominant_color="brown", features=["black nose"], uncertainty="")
        return CharacterCheck(passed=True, species_matches=True, color_matches=True, frame_count=1,
                              consistent_features=True, poses_match_context=True, accessories_match=True,
                              style_matches=True, notes="TEST ONLY")

    def image(self, instruction, destination, reference=None):
        Image.new("RGB", (32, 32), "brown").save(destination)
        return {"provider": "TEST ONLY"}

    translated, voiced = [], []

    def translate(source, language, data, *a):
        translated.append(language)
        return fixture_story("bobo", "brown", language, data)

    def audio(stories, data, cfg, *a):
        voiced.append((sorted(stories), list(cfg["audio_languages"])))
        return AudioManifest(mode="live", provider="TEST ONLY", pages=[])

    monkeypatch.setattr("firefly.providers.TextProvider.generate", text)
    monkeypatch.setattr("firefly.providers.ImageProvider.generate", image)
    monkeypatch.setattr("firefly.pipeline.make_story",
                        lambda scan, main, support, data, *a: fixture_story(main["id"], "brown", "en", data))
    monkeypatch.setattr("firefly.pipeline.translate_story", translate)
    monkeypatch.setattr("firefly.pipeline.build_audio", audio)
    ident = "d" * 24
    folder = tmp_path / f"book-{ident}"
    seen = {}

    def notify(state):
        if state.get("readable") and "partial" not in seen:
            seen["partial"] = json.loads((folder / "result.json").read_text(encoding="utf-8"))
            seen["translated_then"] = list(translated)

    personal = {"character_name": "Bắp", "child": {"age": 6}, "reader_language": "vi", "topic_id": "kindness"}
    final = run_photo(photo, tmp_path, config, personalization=personal, instance_id=ident, notify=notify)
    assert final["status"] == "complete", final
    assert translated[0] == "vi" and seen["translated_then"] == ["vi"]  # The child's language comes first.
    partial = seen["partial"]
    assert partial["status"] == "partial" and set(partial["story_files"]) == {"en", "vi"}
    assert voiced[0] == (["vi"], ["vi"])  # Early voice: only the child's language.
    done = json.loads((folder / "result.json").read_text(encoding="utf-8"))
    assert done["status"] == "complete" and set(done["story_files"]) == {"en", "vi", "fr-FR", "es-ES"}


def _stub(tmp_path, config, calls):
    lock = threading.Lock()

    class Stub:
        log = EventLog(tmp_path / "events.jsonl", "TEST ONLY")

        def synthesize(self, text, language, voice, destination):
            with lock:
                calls.append(text)
            words = text.split()
            write_wav(destination, b"\x10\x27\xf0\xd8" * int(len(words) * 0.4 * 12000))
            return {"provider": "TEST ONLY", "words": [
                {"word": w, "start": i * 0.4, "end": i * 0.4 + 0.35} for i, w in enumerate(words)]}

    Stub.config = config
    return Stub()


def test_pages_voiced_in_parallel_match_the_sequential_book(tmp_path, monkeypatch):
    monkeypatch.setenv("FIREFLY_MODELS", "config/models/shopaikey.json")
    config = load_config(ROOT / "config/submission-lite.json")
    config["audio_languages"] = ["en", "vi"]
    data = world()
    stories = {lang: fixture_story("bobo", "brown", lang, data) for lang in ["en", "vi"]}
    books = {}
    for workers in (1, 3):
        calls = []
        config["audio_concurrency"] = workers
        manifest = build_audio(stories, data, config, _stub(tmp_path, config, calls), tmp_path / f"book{workers}",
                               tmp_path / f"cache{workers}", Aligner(config["alignment"]))
        books[workers] = (manifest, calls)
    one, three = books[1][0], books[3][0]
    assert [(p.language, p.page) for p in three.pages] == [(p.language, p.page) for p in one.pages]
    assert [p.words for p in three.pages] == [p.words for p in one.pages]
    assert [p.duration for p in three.pages] == [p.duration for p in one.pages]
    assert sorted(books[3][1]) == sorted(books[1][1])  # A repeated line is still synthesized once.


def test_edge_voice_waits_longer_when_the_free_service_refuses_a_burst(monkeypatch, tmp_path):
    failures = [ConnectionError("1006")] * 3
    sleeps = []

    class Communicate:
        def __init__(self, text, voice, rate="+0%", pitch="+0Hz", boundary="WordBoundary"):
            pass

        async def stream(self):
            if failures:
                raise failures.pop(0)
            import io
            import wave

            buffer = io.BytesIO()
            with wave.open(buffer, "wb") as f:
                f.setnchannels(1), f.setsampwidth(2), f.setframerate(24000)
                f.writeframes(b"\x10\x27\xf0\xd8" * 12000)
            yield {"type": "audio", "data": buffer.getvalue()}

    monkeypatch.setitem(sys.modules, "edge_tts", types.SimpleNamespace(Communicate=Communicate))
    monkeypatch.setattr("firefly.audio.time.sleep", sleeps.append)
    monkeypatch.setenv("FIREFLY_MODELS", "config/models/shopaikey.json")
    config = load_config(ROOT / "config/submission-lite.json")
    waits = config["edge_retry_seconds"]
    assert len(waits) == 11 and waits == sorted(waits) and waits[-1] == 120  # twelve tries, each wait at least as long
    VoiceProvider(config, EventLog(tmp_path / "e.jsonl", "t"), Budget(tmp_path / "b.json")).synthesize(
        "Hello there", "en", "en-US-AnaNeural", tmp_path / "x.wav")
    assert sleeps == waits[:3]
