"""Live orchestration contracts with explicitly fake providers: zero paid calls.

This reaches paths the authored fixture mode intentionally skips. It is not a
model quality, image identity or commercial speech benchmark.
"""

import json

import pytest
from PIL import Image

from firefly.audio import build_audio, write_wav
from firefly.config import ROOT, character, load_config, world
from firefly.demo import fixture_story
from firefly.models import BackTranslation, IdentityCheck, Outline, Review, Scan, Story
from firefly.pipeline import run_batch


@pytest.mark.parametrize("fail_bonus", [False, True])
def test_live_branches_and_resume_with_fake_providers(tmp_path, monkeypatch, fail_bonus):
    monkeypatch.setenv("FIREFLY_BUDGET_LEDGER", str(tmp_path / "app-ledger.json"))
    data = world()
    source = fixture_story("mimi", "white", "en", data)
    calls = {"text": [], "images": [], "voices": []}
    monkeypatch.setattr(
        "firefly.pipeline.story_characters", lambda *a: (character("mimi", data), character("pip", data))
    )

    def generate(self, instruction, model_type, step, images=None):
        calls["text"].append(step)
        if model_type is Scan:
            return Scan(
                species="rabbit",
                color="white",
                confidence=0.95,
                reason="TEST STUB",
                ambiguous_color=False,
                bbox=[],
            )
        if model_type is IdentityCheck:
            return IdentityCheck(
                passed=True,
                species_matches=True,
                color_matches=True,
                frame_count=1 if step == "character_identity" else 4,
                consistent_features=True,
                poses_match_context=True,
                notes="TEST STUB",
            )
        if model_type is Outline:
            return Outline(
                title=source.title,
                pages=[
                    {
                        **p.model_dump(exclude={"segments", "illustration_prompt", "pose", "expression"}),
                        "beat": p.text,
                    }
                    for p in source.pages
                ],
            )
        if model_type is Story:
            lang = step.removeprefix("translate_") if step.startswith("translate_") else "en"
            return fixture_story("mimi", "white", lang, data)
        if model_type is Review:
            return Review(passed=True, issues=[], notes="TEST STUB")
        if model_type is BackTranslation:
            return BackTranslation(
                language=step.removeprefix("back_translate_"),
                pages=[p.text for p in source.pages],
                differences=[],
            )
        raise AssertionError(step)

    def image(self, instruction, destination, reference=None):
        calls["images"].append(reference.name if reference else None)
        if reference and fail_bonus:
            raise RuntimeError("test sprite failure")
        if reference:
            sheet = Image.new("RGB", (64, 16))
            for index, color in enumerate(["red", "blue", "green", "yellow"]):
                sheet.paste(Image.new("RGB", (16, 16), color), (index * 16, 0))
        else:
            sheet = Image.new("RGB", (16, 16), "white")
        destination.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(destination)
        return {"provider": "TEST STUB"}

    def speech(self, text, language, voice, destination):
        calls["voices"].append(voice)
        frames = int(max(1, len(text.split()) * 0.2) * 24000)
        write_wav(destination, b"\x00\x01" * frames)
        return {"provider": "TEST STUB", "voice": voice}

    monkeypatch.setattr("firefly.providers.TextProvider.generate", generate)
    monkeypatch.setattr("firefly.providers.ImageProvider.generate", image)
    monkeypatch.setattr("firefly.audio.VoiceProvider.synthesize", speech)
    if fail_bonus:

        def build_with_failure(stories, data, config, *args):
            if config["audio_languages"] == ["fr-FR"]:
                raise RuntimeError("test French audio failure")
            return build_audio(stories, data, config, *args)

        monkeypatch.setattr("firefly.pipeline.build_audio", build_with_failure)

        def fail_companion(*args):
            raise RuntimeError("test companion failure")

        monkeypatch.setattr("firefly.voice_cast.build_native_character_narration", fail_companion)
    config = load_config(ROOT / "config/all-bonuses.json")
    config["bonuses"]["word_timing"] = False  # Alignment is tested separately; fake PCM contains no words.
    photo = tmp_path / "photo.png"
    Image.new("RGB", (24, 24), "white").save(photo)
    output = tmp_path / "out"
    first = run_batch([photo], output, config)
    assert first["completed"] == 1, first
    folder = output / first["photos"][0]["id"]
    assert calls["images"] == [None, "character.png"]
    manifest = json.loads((folder / "audio-manifest.json").read_text(encoding="utf-8"))
    if fail_bonus:
        result = json.loads((folder / "result.json").read_text(encoding="utf-8"))
        assert result["animation_file"] is None and result["companion_audio_file"] is None
        assert set(result["bonus_failures"]) == {"animation", "audio_fr-FR", "companion_audio"}
        assert {p["language"] for p in manifest["pages"]} == {"en", "vi", "es-ES"}
        assert all((folder / p["file"]).is_file() for p in manifest["pages"])
        assert (folder / "viewer.html").is_file()
        voices_before = list(calls["voices"])
        assert run_batch([photo], output, config)["completed"] == 1
        assert calls["voices"] == voices_before
        return
    assert set(calls["voices"]) == {"marin", "cedar", "coral"}
    assert len(list((folder / "back-translation").glob("*.json"))) == 3
    assert len(list((folder / "quality").glob("*/result.json"))) == 4
    assert Image.open(folder / "character.gif").n_frames == 4
    assert len(manifest["pages"]) == 32
    assert all(set(p["voices"]) <= {"marin", "cedar"} for p in manifest["pages"])
    assert all("\\" not in p["file"] and (folder / p["file"]).exists() for p in manifest["pages"])
    companion = json.loads((folder / "audio-manifest-character.json").read_text(encoding="utf-8"))
    assert len(companion["pages"]) == 32
    assert all("marin" not in p["voices"] for p in companion["pages"])
    assert all((folder / p["file"]).exists() for p in companion["pages"])
    assert (
        json.loads((folder / "character-voice.json").read_text(encoding="utf-8"))["method"]
        == "native_openai_performance"
    )
    before = {key: len(value) for key, value in calls.items()}
    assert run_batch([photo], output, config)["completed"] == 1
    assert {key: len(value) for key, value in calls.items()} == before
