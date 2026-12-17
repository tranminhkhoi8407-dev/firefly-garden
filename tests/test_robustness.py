"""Bonus failures, review flags, story rules and the Part B pair command, with fake providers only.

These are orchestration contracts: zero paid calls, no model-quality claim.
"""

import json

import pytest
from PIL import Image

from firefly.audio import write_wav
from firefly.config import ROOT, character, load_config, world
from firefly.demo import fixture_story
from firefly.models import (
    Appearance,
    BackTranslation,
    CharacterCheck,
    Issue,
    Outline,
    Review,
    Scan,
    SpriteCheck,
    Story,
)
from firefly.pipeline import run_batch
from firefly.topics import auto_topic, catalog, topic_for
from firefly.validation import validate_story


def _language(step: str) -> str:
    for prefix in ("translate_", "repair_"):
        if step.startswith(prefix):
            rest = step.removeprefix(prefix)
            return rest.rsplit("_", 1)[0] if prefix == "repair_" else rest
    return "en"


def fake_providers(monkeypatch, *, sprite_ok=True, review=None, character_check=None):
    data = world()
    source = fixture_story("mimi", "white", "en", data)
    calls = {"text": [], "images": [], "voices": []}
    monkeypatch.setattr(
        "firefly.pipeline.story_characters", lambda *a: (character("mimi", data), character("pip", data))
    )

    def generate(self, instruction, model_type, step, images=None):
        calls["text"].append(step)
        if model_type is Scan:
            return Scan(species="rabbit", color="white", confidence=0.95, reason="STUB", ambiguous_color=False,
                        bbox=[])
        if model_type is Appearance:
            return Appearance(species="rabbit", dominant_color="white", features=["no visible accessories"],
                              uncertainty="STUB")
        if model_type is CharacterCheck:
            return character_check or CharacterCheck(
                passed=True, species_matches=True, color_matches=True, frame_count=1, consistent_features=True,
                poses_match_context=True, accessories_match=True, style_matches=True, notes="STUB")
        if model_type is SpriteCheck:
            return SpriteCheck(
                passed=sprite_ok, species_matches=True, color_matches=True, frame_count=4,
                consistent_features=sprite_ok, poses_match_context=True, accessories_match=True,
                style_matches=True, single_row=True, notes="STUB")
        if model_type is Outline:
            return Outline(title=source.title, pages=[
                {**p.model_dump(exclude={"segments", "illustration_prompt", "pose", "expression"}), "beat": p.text}
                for p in source.pages])
        if model_type is Story:
            return fixture_story("mimi", "white", _language(step), data)
        if model_type is Review:
            return (review or (lambda s: Review(passed=True, issues=[], notes="STUB")))(step)
        if model_type is BackTranslation:
            return BackTranslation(language=step.removeprefix("back_translate_"),
                                   pages=[p.text for p in source.pages], differences=[])
        raise AssertionError(step)

    def image(self, instruction, destination, reference=None):
        calls["images"].append(getattr(reference, "name", None))
        sheet = Image.new("RGB", (64, 16))
        for index, color in enumerate(["red", "blue", "green", "yellow"]):
            sheet.paste(Image.new("RGB", (16, 16), color), (index * 16, 0))
        destination.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(destination)
        return {"provider": "STUB"}

    def speech(self, text, language, voice, destination):
        calls["voices"].append(voice)
        frames = int(max(1, len(text.split()) * 0.4) * 24000)
        write_wav(destination, b"\x00\x40" * frames)
        return {"provider": "STUB", "voice": voice, "duration": frames / 24000}

    monkeypatch.setattr("firefly.providers.TextProvider.generate", generate)
    monkeypatch.setattr("firefly.providers.ImageProvider.generate", image)
    monkeypatch.setattr("firefly.audio.VoiceProvider.synthesize", speech)
    return calls


def lite(tmp_path, monkeypatch):
    monkeypatch.setenv("FIREFLY_BUDGET_LEDGER", str(tmp_path / "ledger.json"))
    monkeypatch.setattr("firefly.config.paid_api_paused", lambda: False)
    monkeypatch.setattr("firefly.audio.require_paid_api", lambda: None)
    config = load_config(ROOT / "config/submission-lite.json")
    config["story_topic"] = None  # The fixture story is not written for a topic route.
    photo = tmp_path / "photo.png"
    Image.new("RGB", (24, 24), "white").save(photo)
    return config, photo


def test_bonus_and_semantic_failures_are_flagged_not_fatal(tmp_path, monkeypatch):
    def review(step):
        if step.startswith("review_fr-FR"):
            return Review(passed=False, notes="STUB", issues=[
                Issue(code="naturalness", page=2, detail="STUB literal phrase", group="natural")])
        return Review(passed=True, issues=[], notes="STUB")

    calls = fake_providers(monkeypatch, sprite_ok=False, review=review)
    config, photo = lite(tmp_path, monkeypatch)
    first = run_batch([photo], tmp_path / "out", config)
    assert first["completed"] == 1, first
    flags = first["photos"][0]["bonus_failures"]
    assert set(flags) == {"animation", "translation_review_fr-FR"}
    folder = tmp_path / "out" / first["photos"][0]["id"]
    assert not (folder / "character.gif").exists() and (folder / "animation-failure.json").exists()
    fr = json.loads((folder / "quality/fr-FR/result.json").read_text(encoding="utf-8"))
    assert fr["passed"] is False and fr["available_for_review"] is True
    result = json.loads((folder / "result.json").read_text(encoding="utf-8"))
    assert result["bonus_failures"] == flags and result["status"] == "complete"
    # A rerun resumes: the recorded bonus failure is not paid for again.
    before = {k: len(v) for k, v in calls.items()}
    again = run_batch([photo], tmp_path / "out", config)
    assert again["completed"] == 1 and {k: len(v) for k, v in calls.items()} == before
    assert set(again["photos"][0]["bonus_failures"]) == set(flags)


def test_safety_finding_still_fails_the_photo(tmp_path, monkeypatch):
    def review(step):
        if step.startswith("review_vi"):
            return Review(passed=False, notes="STUB", issues=[
                Issue(code="unsafe", page=3, detail="STUB frightening wording", group="safety")])
        return Review(passed=True, issues=[], notes="STUB")

    fake_providers(monkeypatch, review=review)
    config, photo = lite(tmp_path, monkeypatch)
    result = run_batch([photo], tmp_path / "out", config)
    assert result["failed"] == 1 and result["photos"][0]["step"] == "translate_vi"


@pytest.mark.parametrize("core_ok", [True, False])
def test_character_style_flag_is_kept_but_wrong_species_fails(tmp_path, monkeypatch, core_ok):
    check = CharacterCheck(
        passed=False, species_matches=core_ok, color_matches=True, frame_count=1, consistent_features=True,
        poses_match_context=True, accessories_match=True, style_matches=False, notes="STUB style mismatch")
    fake_providers(monkeypatch, character_check=check)
    config, photo = lite(tmp_path, monkeypatch)
    result = run_batch([photo], tmp_path / "out", config)
    if core_ok:
        assert result["completed"] == 1
        assert "character_review" in result["photos"][0]["bonus_failures"]
    else:
        assert result["failed"] == 1 and result["photos"][0]["step"] == "character"


def test_a_finished_book_never_fails_over_its_pose_cut_outs(tmp_path, monkeypatch):
    # A clean install once lacked OpenCV: the paid book then failed at its very last, presentation-only step.
    fake_providers(monkeypatch)
    config, photo = lite(tmp_path, monkeypatch)

    def missing_opencv(folder):
        raise ModuleNotFoundError("No module named 'cv2'")

    monkeypatch.setattr("firefly.pipeline.make_pose_frames", missing_opencv)
    summary = run_batch([photo], tmp_path / "out", config)
    assert summary["completed"] == 1, summary
    folder = tmp_path / "out" / summary["photos"][0]["id"]
    assert json.loads((folder / "result.json").read_text(encoding="utf-8"))["pose_frames"] is None
    events = [json.loads(line) for line in (folder / "events.jsonl").read_text(encoding="utf-8").splitlines()]
    assert any(e["step"] == "pose_frames" and e.get("error_type") == "ModuleNotFoundError" for e in events)


def test_the_quickstart_lockfile_has_the_local_image_packages():
    pins = {line.split("==")[0].lower() for line in (ROOT / "requirements.lock").read_text(encoding="utf-8").splitlines()
            if "==" in line and not line.startswith("#")}
    assert {"numpy", "opencv-python"} <= pins


def test_auto_topic_follows_main_character_value_and_routes_differ():
    data = world()
    assert {s: auto_topic(s, data, "seed") for s in data["species"]} == {
        "rabbit": "courage", "cat": "curiosity", "dog": "kindness", "duck": "creativity", "turtle": "perseverance"}
    routes = {t["id"]: tuple(topic_for(t["id"], "x")["page_areas"]) for t in catalog()}
    assert len(set(routes.values())) == len(routes)
    for areas in routes.values():
        assert areas[0] == areas[1] and len(set(areas[2:6])) == 1 and areas[6] == areas[7]


def test_slogan_must_be_spoken_once_and_never_in_narration():
    data = world()
    story = fixture_story("mimi", "white", "en", data)
    assert not validate_story(story, data)
    slogan = character("mimi", data)["locales"]["en"]["slogan"]
    repeated = story.model_copy(deep=True)
    repeated.pages[7].segments[-1].speaker = "mimi"
    repeated.pages[7].segments[-1].text = slogan
    narrated = story.model_copy(deep=True)
    narrated.pages[0].segments[0].text += f" She said, {slogan}"
    assert "slogan_repeated" in {i.code for i in validate_story(repeated, data)}
    assert "slogan_in_narration" in {i.code for i in validate_story(narrated, data)}


def test_character_pairs_without_photo_make_a_contact_sheet(tmp_path, monkeypatch):
    from firefly.character_grid import generate_pairs, parse_pairs

    fake_providers(monkeypatch)
    config, _ = lite(tmp_path, monkeypatch)
    with pytest.raises(ValueError, match="Invalid pair"):
        parse_pairs(["horse:white"], False, world())
    assert len(parse_pairs([], True, world())) == 25
    summary = generate_pairs([("duck", "black"), ("turtle", "white")], tmp_path / "chars", config,
                             progress=lambda m: None)
    assert summary["review_passed"] == 2 and (tmp_path / "chars/grid.png").exists()
    prompt = (tmp_path / "chars/duck-black/character.prompt.txt").read_text(encoding="utf-8")
    assert "black duck" in prompt and "no clothing" in prompt and "pouch" not in prompt


def _realtime(tmp_path, monkeypatch, attempts):
    import base64

    from firefly.audio import VoiceProvider
    from firefly.storage import Budget, EventLog

    monkeypatch.setattr("firefly.config.paid_api_paused", lambda: False)
    monkeypatch.setattr("time.sleep", lambda s: None)
    monkeypatch.setenv("OPENAI_API_KEY", "test-secret")
    cfg = load_config()
    cfg["voice"]["speed"] = 1
    queue = []
    for raw, transcript in attempts:
        queue.append([
            {"type": "session.updated"},
            {"type": "response.output_audio.delta", "delta": base64.b64encode(raw).decode()},
            {"type": "response.output_audio_transcript.done", "transcript": transcript},
            {"type": "response.done", "response": {"status": "completed", "usage": {}}},
        ])

    class Socket:
        def __enter__(self):
            self.events = queue.pop(0)
            return self

        def __exit__(self, *args):
            pass

        def send(self, value):
            pass

        def recv(self, **kwargs):
            return json.dumps(self.events.pop(0))

    monkeypatch.setattr("websockets.sync.client.connect", lambda *a, **kw: Socket())
    log = tmp_path / "log.jsonl"
    return VoiceProvider(cfg, EventLog(log, "t"), Budget(tmp_path / "b.json")), queue, log


def test_tts_retries_when_the_voice_does_not_read_verbatim(tmp_path, monkeypatch):
    tone = b"\x00\x10" * 24000
    voice, queue, log = _realtime(tmp_path, monkeypatch, [
        (tone, "Sure! Here is your story: once upon a time"), (tone, "Rabbit Mimi hops to the gate.")])
    result = voice.synthesize("Rabbit Mimi hops to the gate.", "en", "marin", tmp_path / "a.wav")
    assert not queue and result["verbatim_check"] == "passed" and result["transcript_similarity"] > 0.95
    assert "transcript_mismatch" in log.read_text(encoding="utf-8")


def test_tts_silent_audio_is_retried_then_rejected(tmp_path, monkeypatch):
    from firefly.providers import ProviderError

    silent = b"\x00\x00" * 24000
    voice, _, _ = _realtime(tmp_path, monkeypatch, [(silent, "Hi.")] * 3)
    with pytest.raises(ProviderError, match="retries exhausted"):
        voice.synthesize("Hi.", "en", "marin", tmp_path / "s.wav")


def test_duration_window_rejects_truncated_or_rambling_speech():
    from firefly.audio import plausible_duration

    low, high = plausible_duration(30, {})
    assert 5 < low < 6 and 37 < high < 39
    assert plausible_duration(1, {})[0] == 0.3


def test_yolo_rules_skip_parent_classes_and_keep_unknowns():
    from scripts.yolo_animal_scan import choose_detection

    def d(label, conf, area=0.3):
        return {"label": label, "conf": conf, "area_ratio": area, "box": (0, 0, 1, 1)}

    # A larger, more confident "mammal" or "person" box no longer hides the rabbit.
    assert choose_detection([d("mammal", 0.9, 0.6), d("person", 0.8, 0.5), d("rabbit", 0.6)])[1] == "rabbit"
    # A generic bird is a duck candidate (the vision review confirms or rejects it).
    assert choose_detection([d("bird", 0.7), d("animal", 0.9)])[1] == "duck"
    # A dominant horse with a faint false dog stays unknown.
    chosen, species = choose_detection([d("horse", 0.9, 0.5), d("dog", 0.3, 0.05)])
    assert species is None and chosen["label"] == "horse"
    assert choose_detection([d("reptile", 0.8)]) == (None, None)


def test_full_profile_book_exports_for_the_bookshelf(tmp_path, monkeypatch):
    from firefly.models import SceneCheck
    from scripts.export_live import export_book

    fake_providers(monkeypatch)
    original = __import__("firefly.providers", fromlist=["TextProvider"]).TextProvider.generate

    def generate(self, instruction, model_type, step, images=None):
        if model_type is SceneCheck:
            ok = step != "scene_identity_3"  # One scene keeps failing its review.
            return SceneCheck(passed=ok, main_identity=ok, supporting_identity=True, only_allowed_cast=True,
                              action_matches=True, style_matches=True, safe=True, notes="STUB")
        return original(self, instruction, model_type, step, images)

    monkeypatch.setattr("firefly.providers.TextProvider.generate", generate)
    monkeypatch.setenv("FIREFLY_BUDGET_LEDGER", str(tmp_path / "ledger.json"))
    monkeypatch.setattr("firefly.config.paid_api_paused", lambda: False)
    monkeypatch.setattr("firefly.audio.require_paid_api", lambda: None)
    config = load_config(ROOT / "config/web.json")
    config.update(story_topic=None, scan={"provider": "vision_api"})
    photo = tmp_path / "photo.png"
    Image.new("RGB", (24, 24), "white").save(photo)
    summary = run_batch([photo], tmp_path / "out", config)
    assert summary["completed"] == 1, summary
    book = summary["photos"][0]
    assert set(book["bonus_failures"]) == {"illustration_3"}
    source = tmp_path / "out" / book["id"]
    result = json.loads((source / "result.json").read_text(encoding="utf-8"))
    assert "3" not in result["illustrations"] and len(result["illustrations"]) == 7
    (source / "poses").mkdir(exist_ok=True)
    Image.new("RGBA", (24, 24)).save(source / "poses/page-01.png")
    (source / "pose-frames.json").write_text("{}", encoding="utf-8")
    result["pose_frames"] = {"1": "poses/page-01.png"}
    destination = tmp_path / "samples" / book["id"]
    export_book(source, destination, result)
    assert (destination / "poses/page-01.png").exists() and (destination / "pose-frames.json").exists()
    assert (destination / "cast/pip/character.png").exists()
    assert (destination / "illustrations/page-1.png").exists()
    assert not any("attempts" in p.parts for p in destination.rglob("*"))
    assert (destination / "audio/en/page-01.mp3").exists() and (destination / "viewer.html").exists()


def test_greetings_are_read_from_the_ui_texts_and_use_the_guidance_voice():
    from scripts.prepare_greetings import CALLS, DEFAULT_HELLO, guidance_voice, read_greetings

    greetings = read_greetings()
    assert set(greetings) == {"mimi", "nori", "bobo", "lulu", "tilo"}
    assert guidance_voice() == "marin"
    assert set(CALLS) == {"mimi", "nori", "bobo", "lulu"} and DEFAULT_HELLO["vi"] == "Chào bé!"
    data = world()
    for friend, texts in greetings.items():
        actor = character(friend, data)
        for locale in ["vi", "en", "fr-FR", "es-ES"]:
            text = texts[locale]
            # Calls are real sounds now; each greeting names the friend and ends with its slogan.
            assert not any(c in text.lower() for c in ["meow", "gâu", "cạp", "woof", "quack", "coin-coin", "guau"])
            assert actor["locales"][locale]["name"] in text
            assert text.endswith(actor["locales"][locale]["slogan"].replace(" !", "\u00a0!"))


def test_key_source_flags_environment_override(tmp_path, monkeypatch):
    from firefly import preflight

    (tmp_path / ".env").write_text("OPENAI_API_KEY=sk-new-key-1234567890abcd\n", encoding="utf-8")
    monkeypatch.setattr(preflight, "ROOT", tmp_path)
    monkeypatch.setenv("OPENAI_API_KEY", "sk-old-key-0987654321wxyz")
    info = preflight.key_source()
    assert "overrides .env" in info["source"] and "wxyz" in info["warning"] and "abcd" in info["warning"]
    assert "sk-old" not in info["warning"]  # Never reveals more than the last 4 characters.
    monkeypatch.setenv("OPENAI_API_KEY", "sk-new-key-1234567890abcd")
    monkeypatch.setenv("OPENAI_BASE_URL", "")
    info = preflight.key_source()
    assert (info["source"], info["ends_with"], info["base_url_source"]) == (".env", "abcd", "default")
    assert "warning" not in info
    # A stale shell OPENAI_BASE_URL that differs from .env is flagged too.
    (tmp_path / ".env").write_text("OPENAI_API_KEY=sk-new-key-1234567890abcd\n"
                                   "OPENAI_BASE_URL=https://api.shopaikey.com/v1\n", encoding="utf-8")
    monkeypatch.setenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
    info = preflight.key_source()
    assert "overrides .env" in info["base_url_source"] and "OPENAI_BASE_URL" in info["warning"]
