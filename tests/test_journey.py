"""Reference/name/resume contracts with fake APIs. These are not live quality evidence."""

import json

import pytest
from PIL import Image

from firefly.config import ROOT, load_config, world
from firefly.demo import fixture_story
from firefly.models import Appearance, AudioManifest, CharacterCheck, Scan
from firefly.personalization import personalize, validate_name
from firefly.pipeline import run_photo
from firefly.storage import digest


def test_personalization_is_local_and_keeps_species_prefix():
    original = world()
    data = personalize(original, "bobo", "Bắp")
    main = next(c for c in data["characters"] if c["id"] == "bobo")
    assert main["locales"]["vi"]["name"] == "Chó Bắp"
    assert main["locales"]["en"]["name"] == "Dog Bắp"
    assert main["skill"] == next(c for c in original["characters"] if c["id"] == "bobo")["skill"]
    assert original == world()
    with pytest.raises(ValueError):
        personalize(original, "bobo", "Pip")
    for unsafe in ["", "<script>", "Name123", "a" * 29, "hello\x00"]:
        with pytest.raises(ValueError):
            validate_name(unsafe)


@pytest.mark.parametrize("yolo_species", ["dog", "unknown"])
def test_photo_reference_survives_naming_without_regenerating_character(tmp_path, monkeypatch, yolo_species):
    config = load_config(ROOT / "config/web.json")
    monkeypatch.setenv("FIREFLY_BUDGET_LEDGER", str(tmp_path / "ledger.json"))
    config["bonuses"]["translation_review"] = False
    config["bonuses"]["back_translation"] = False
    config["bonuses"]["animation"] = False
    config["bonuses"]["illustrations"] = False
    photo = tmp_path / "my-dog.png"
    Image.new("RGB", (32, 32), "yellow").save(photo)
    calls = {"image": 0, "story": 0}

    monkeypatch.setattr(
        "firefly.scan.scan_yolo",
        lambda *a: Scan(
            species=yolo_species,
            color="brown" if yolo_species != "unknown" else None,
            confidence=0.9,
            reason="TEST",
            ambiguous_color=False,
            bbox=[0, 0, 1, 1],
        ),
    )

    def text(self, instruction, kind, step, images=None):
        if kind is Appearance:
            return Appearance(
                species="dog", dominant_color="yellow", features=["red nose", "folded ears"], uncertainty=""
            )
        assert kind is CharacterCheck
        assert len(images) == 2 and images[0].name == "input.jpg"
        assert "red nose" in instruction
        return CharacterCheck(
            passed=True,
            species_matches=True,
            color_matches=True,
            frame_count=1,
            consistent_features=True,
            poses_match_context=True,
            notes="TEST ONLY",
            accessories_match=True,
            style_matches=True,
        )

    def image(self, instruction, destination, reference=None):
        calls["image"] += 1
        if calls["image"] == 1:  # Photo -> 2.5D painting.
            assert destination.name == "character-painted.png" and reference.name == "input.jpg"
        else:  # Photo + painting + garden friend style -> 3D portrait.
            assert [r.name for r in reference[:2]] == ["input.jpg", "character-painted.png"]
            assert "PAINTED STEP: When a second image" in instruction
        reference = reference[0] if isinstance(reference, list) else reference
        assert reference.name == "input.jpg" and "red nose" in instruction
        Image.new("RGB", (32, 32), "yellow").save(destination)
        return {"provider": "TEST ONLY", "reference": reference.name}

    def story(scan, main, support, data, provider, folder, cfg):
        calls["story"] += 1
        assert main["given_name"] == "Bắp"
        return fixture_story(main["id"], scan.color, "en", data)

    monkeypatch.setattr("firefly.providers.TextProvider.generate", text)
    monkeypatch.setattr("firefly.providers.ImageProvider.generate", image)
    monkeypatch.setattr("firefly.pipeline.make_story", story)
    monkeypatch.setattr(
        "firefly.pipeline.translate_story",
        lambda s, lang, data, *a: fixture_story("bobo", "yellow", lang, data),
    )
    monkeypatch.setattr(
        "firefly.pipeline.build_audio", lambda *a: AudioManifest(mode="live", provider="TEST ONLY", pages=[])
    )
    identifier = "a" * 24
    prepared = run_photo(photo, tmp_path, config, stop_after="character", instance_id=identifier)
    assert prepared["status"] == "interrupted" and calls == {"image": 2, "story": 0}
    folder = tmp_path / f"book-{identifier}"
    character_hash = digest((folder / "character.png").read_bytes())
    finished = run_photo(
        photo, tmp_path, config, personalization={"character_name": "Bắp"}, instance_id=identifier
    )
    assert finished["status"] == "complete", finished
    assert calls == {"image": 2, "story": 1}
    assert digest((folder / "character.png").read_bytes()) == character_hash
    assert "resume_hit" in (folder / "events.jsonl").read_text(encoding="utf8")
    saved = json.loads((folder / "result.json").read_text(encoding="utf8"))
    assert saved["input_sha256"] == digest(photo.read_bytes())
    assert saved["character_painted_file"] == "character-painted.png"
    assert saved["scan"]["color"] == "yellow"
    assert saved["personalization"]["character_name"] == "Bắp"
    for locale in ["en", "vi", "fr-FR", "es-ES"]:
        story_data = json.loads((folder / f"stories/{locale}.json").read_text(encoding="utf8"))
        assert len(story_data["pages"]) == 8 and "Bắp" in json.dumps(story_data, ensure_ascii=False)


def test_five_selected_areas_exist():
    cfg = load_config(ROOT / "config/web.json")
    assert len(cfg["area_ids"]) == 5
    assert set(cfg["area_ids"]) <= {area["id"] for area in world()["areas"]}
