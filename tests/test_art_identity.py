"""Contract tests only: fake images/reviews never establish live recognition or art accuracy."""

import json

import pytest
from PIL import Image

from firefly.art import art_variables
from firefly.character_generation import create_character
from firefly.models import Appearance, CharacterCheck, Scan
from firefly.providers import prompt
from firefly.scan import refine_scan


@pytest.mark.parametrize(
    "species,color",
    [("dog", "white"), ("cat", "orange"), ("rabbit", "black"), ("duck", "yellow"), ("turtle", "brown")],
)
def test_structured_portrait_prompt_supports_five_pairs(species, color):
    text = prompt(
        "character",
        species=species,
        color=color,
        name="TEST",
        visual="red nose",
        appearance="no visible accessories",
        **art_variables(True),
    )
    assert species in text and color in text and "3D" in text and "matte-clay" in text and "red nose" in text
    assert "Add NO bows" in text and "NEGATIVE" in text


@pytest.mark.parametrize(
    "raw_species,observed_species,color,expected",
    [
        ("dog", "dog", "white", "dog"),
        ("unknown", "duck", "yellow", "duck"),
        ("dog", "cat", "black", "unknown"),
        ("dog", "unknown", None, "unknown"),
        ("unknown", "unknown", None, "unknown"),
    ],
)
def test_final_scan_shared_unknown_gate(raw_species, observed_species, color, expected):
    raw = Scan(
        species=raw_species,
        color="brown" if raw_species != "unknown" else None,
        confidence=0.8,
        reason="TEST",
        ambiguous_color=False,
        bbox=[],
    )
    result = refine_scan(
        raw, Appearance(species=observed_species, dominant_color=color, features=[], uncertainty="")
    )
    assert result.species == expected
    assert result.color == (color if expected != "unknown" else None)


def test_invented_bow_is_repaired_once_and_resume_does_not_repay(tmp_path):
    calls = {"images": 0, "reviews": 0}
    source = tmp_path / "source.jpg"
    Image.new("RGB", (24, 24), "white").save(source)

    class Images:
        def generate(self, instruction, destination, reference):
            calls["images"] += 1
            photo, style = reference
            assert photo == source and style.name.endswith("-1.png") and "Add NO bows" in instruction
            assert "STYLE REFERENCE ONLY" in instruction
            if calls["images"] == 2:
                assert "invented bow" in instruction
            Image.new("RGB", (24, 24), "white" if calls["images"] == 1 else "ivory").save(destination)
            return {"provider": "TEST"}

    class Text:
        def generate(self, instruction, kind, step, images):
            calls["reviews"] += 1
            assert kind is CharacterCheck and "even if small" in instruction
            okay = calls["reviews"] > 1
            return CharacterCheck(
                passed=okay,
                species_matches=True,
                color_matches=True,
                frame_count=1,
                consistent_features=True,
                poses_match_context=True,
                accessories_match=okay,
                style_matches=True,
                notes="Remove the invented bow" if not okay else "TEST PASS",
            )

    args = (
        Scan(species="dog", color="white", confidence=0.9, reason="TEST", ambiguous_color=False, bbox=[]),
        {"given_name": "TEST", "visual": "black nose, no visible accessories"},
        Images(),
        Text(),
        tmp_path,
        {"image": {"model": "TEST"}, "text": {"model": "TEST"}, "max_character_repairs": 1},
        source,
    )
    create_character(*args)
    create_character(*args)
    assert calls == {"images": 2, "reviews": 2}
    failed = list((tmp_path / "character-attempts").glob("*/character-check.json"))
    assert len(failed) == 1 and json.loads(failed[0].read_text())["accessories_match"] is False


@pytest.mark.parametrize("species", ["dog", "cat", "rabbit", "duck", "turtle"])
def test_style_reference_is_a_garden_friend_of_another_species(species):
    from firefly.art import style_reference
    from firefly.config import world

    ref = style_reference(species)
    friend = next(c for c in world()["characters"] if ref.name == f"{c['id']}-1.png")
    assert friend["species"] != species
    with Image.open(ref) as image:
        assert image.mode == "RGB"
