"""Photo -> 2.5D painting -> 3D portrait contracts with fake APIs. Not live quality evidence."""

import json

from PIL import Image

from firefly.config import ROOT, load_config
from firefly.demo import fixture_story
from firefly.models import Appearance, AudioManifest, CharacterCheck, Scan
from firefly.pipeline import run_photo
from firefly.providers import ProviderError


def fake_world(tmp_path, monkeypatch, painting_fails):
    config = load_config(ROOT / "config/web.json")
    monkeypatch.setenv("FIREFLY_BUDGET_LEDGER", str(tmp_path / "ledger.json"))
    for bonus in ["translation_review", "back_translation", "animation", "illustrations"]:
        config["bonuses"][bonus] = False
    photo = tmp_path / "dog.png"
    Image.new("RGB", (32, 32), "brown").save(photo)
    drawn = []
    monkeypatch.setattr(
        "firefly.scan.scan_yolo",
        lambda *a: Scan(species="dog", color="brown", confidence=0.9, reason="TEST", ambiguous_color=False, bbox=[0, 0, 1, 1]),
    )

    def text(self, instruction, kind, step, images=None):
        if kind is Appearance:
            return Appearance(species="dog", dominant_color="brown", features=["white blaze"], uncertainty="")
        return CharacterCheck(
            passed=True, species_matches=True, color_matches=True, frame_count=1, consistent_features=True,
            poses_match_context=True, notes="TEST ONLY", accessories_match=True, style_matches=True,
        )

    def image(self, instruction, destination, reference=None):
        refs = reference if isinstance(reference, list) else [reference]
        drawn.append((destination.name, [r.name for r in refs]))
        if destination.name == "character-painted.png" and painting_fails:
            raise ProviderError("TEST: image refused")
        Image.new("RGB", (32, 32), "tan").save(destination)
        return {"provider": "TEST ONLY"}

    monkeypatch.setattr("firefly.providers.TextProvider.generate", text)
    monkeypatch.setattr("firefly.providers.ImageProvider.generate", image)
    monkeypatch.setattr("firefly.pipeline.make_story", lambda scan, main, *a: fixture_story(main["id"], "brown", "en", a[1]))
    monkeypatch.setattr("firefly.pipeline.translate_story", lambda s, lang, data, *a: fixture_story("bobo", "brown", lang, data))
    monkeypatch.setattr("firefly.pipeline.build_audio", lambda *a: AudioManifest(mode="live", provider="TEST ONLY", pages=[]))
    return photo, config, drawn


def test_painting_comes_first_and_is_a_reference_for_the_3d_portrait(tmp_path, monkeypatch):
    photo, config, drawn = fake_world(tmp_path, monkeypatch, painting_fails=False)
    result = run_photo(photo, tmp_path / "out", config, instance_id="d" * 24)
    assert result["status"] == "complete", result
    assert drawn[0] == ("character-painted.png", ["input.jpg"])
    assert drawn[1][0] == "character.png" and drawn[1][1][:2] == ["input.jpg", "character-painted.png"]
    saved = json.loads((tmp_path / "out" / f"book-{'d' * 24}" / "result.json").read_text(encoding="utf8"))
    assert saved["character_painted_file"] == "character-painted.png"


def test_a_refused_painting_never_stops_the_book(tmp_path, monkeypatch):
    photo, config, drawn = fake_world(tmp_path, monkeypatch, painting_fails=True)
    result = run_photo(photo, tmp_path / "out", config, instance_id="e" * 24)
    assert result["status"] == "complete", result
    assert drawn[1][0] == "character.png" and "character-painted.png" not in drawn[1][1]
    assert result["bonus_failures"]["painted_step"] == "ProviderError"
    saved = json.loads((tmp_path / "out" / f"book-{'e' * 24}" / "result.json").read_text(encoding="utf8"))
    assert saved["character_painted_file"] is None
