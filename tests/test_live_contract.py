"""Live orchestration contracts with explicitly fake providers: zero paid calls.

This reaches paths the authored fixture mode intentionally skips. It is not a
model quality, image identity or commercial speech benchmark.
"""

import json

from PIL import Image

from firefly.audio import write_wav
from firefly.config import ROOT, character, load_config, world
from firefly.demo import fixture_story
from firefly.models import (
    BackTranslation,
    CharacterCheck,
    IdentityCheck,
    Outline,
    Review,
    Scan,
    SpriteCheck,
    Story,
)
from firefly.pipeline import run_batch


def test_live_branches_and_resume_with_fake_providers(tmp_path, monkeypatch):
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
        if model_type in (IdentityCheck, CharacterCheck, SpriteCheck):
            return model_type(
                passed=True,
                species_matches=True,
                color_matches=True,
                frame_count=1 if step == "character_identity" else 4,
                consistent_features=True,
                poses_match_context=True,
                notes="TEST STUB",
                **({"single_row": True} if model_type is SpriteCheck else {}),
                **(
                    {"accessories_match": True, "style_matches": True}
                    if model_type in (CharacterCheck, SpriteCheck)
                    else {}
                ),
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
    config = load_config(ROOT / "config/all-bonuses.json")
    config["bonuses"]["word_timing"] = False  # Alignment is tested separately; fake PCM contains no words.
    photo = tmp_path / "photo.png"
    Image.new("RGB", (24, 24), "white").save(photo)
    output = tmp_path / "out"
    first = run_batch([photo], output, config)
    assert first["completed"] == 1, first
    folder = output / first["photos"][0]["id"]
    assert calls["images"] == [None, "character.png"]
    assert set(calls["voices"]) == {"marin", "cedar", "coral", "sage"}
    assert len(list((folder / "back-translation").glob("*.json"))) == 3
    assert len(list((folder / "quality").glob("*/result.json"))) == 4
    assert Image.open(folder / "character.gif").n_frames == 4
    manifest = json.loads((folder / "audio-manifest.json").read_text(encoding="utf-8"))
    assert len(manifest["pages"]) == 32
    vi_voices = {voice for page in manifest["pages"] if page["language"] == "vi" for voice in page["voices"]}
    en_voices = {voice for page in manifest["pages"] if page["language"] == "en" for voice in page["voices"]}
    assert "sage" in vi_voices and "marin" not in vi_voices
    assert "marin" in en_voices and "sage" not in en_voices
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
