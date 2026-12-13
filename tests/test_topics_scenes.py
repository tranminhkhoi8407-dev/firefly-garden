"""Authored/fake contract tests, not live art or narrative quality evidence."""

import json

import pytest
from PIL import Image

from firefly.config import load_config, world
from firefly.content import story_characters
from firefly.demo import fixture_story
from firefly.models import Appearance, CharacterCheck, Scan, SceneCheck, SpriteCheck, StoryReview
from firefly.pipeline import run_photo
from firefly.topics import catalog, topic_for
from firefly.validation import validate_evidence, validate_story


def test_topics_use_configured_skills_and_stable_varied_situations():
    data = world()
    scan = Scan(species="dog", color="white", confidence=0.9, reason="TEST", ambiguous_color=False, bbox=[])
    assert len(catalog()) == 5
    for topic in catalog():
        chosen = topic_for(topic["id"], "book-1")
        assert chosen == topic_for(topic["id"], "book-1")
        assert len(chosen["page_areas"]) == 8
        assert 2 <= len(set(chosen["page_areas"])) <= 3
        data["story_theme"] = chosen
        main, support = story_characters(scan, data, "0" * 64)
        # The second character is the first 3D garden friend of the topic that is not a dog.
        expected = next(h for h in topic["helper_ids"] if h != "bobo")
        assert main["skill"] and support["id"] == expected and support["species"] != "dog"
        assert {topic_for(topic["id"], str(i))["situation_id"] for i in range(30)} == {
            f"{topic['id']}-{i}" for i in range(1, 4)
        }
    with pytest.raises(ValueError, match="Unknown story topic"):
        topic_for("untrusted text", "book")


def test_route_and_evidence_require_actual_page_segments():
    data = world()
    story = fixture_story("bobo", "white", "en", data)
    data["story_theme"] = topic_for("curiosity", "book")
    assert any(i.code == "story_route" for i in validate_story(story, data))
    evidence = dict(
        passed=True,
        issues=[],
        notes="TEST citation existence only, not semantic quality",
        skill_evidence=[
            {"character_id": cid, "page": 1, "segment_id": story.pages[0].segments[0].id, "effect": "TEST"}
            for cid in [story.main_id, story.supporting_id]
        ],
        move_evidence=[
            {
                "page": p.number,
                "source_page": 1,
                "segment_id": story.pages[0].segments[0].id,
                "reason_is_explicit": True,
            }
            for i, p in enumerate(story.pages)
            if i and p.area_id != story.pages[i - 1].area_id
        ],
    )
    assert not validate_evidence(story, StoryReview(**evidence))
    evidence["skill_evidence"][0]["page"] = 8  # Existing ID cited on the wrong page cannot pass.
    assert any(i.code == "skill_evidence" for i in validate_evidence(story, StoryReview(**evidence)))


def test_critic_cannot_invent_skill_or_movement_quotes():
    story = fixture_story("bobo", "white", "en", world())
    review = StoryReview(
        passed=True,
        issues=[],
        notes="TEST",
        skill_evidence=[
            {"character_id": "bobo", "page": 1, "segment_id": "invented-evidence", "effect": "finds it"},
        ],
        move_evidence=[],
    )
    issues = validate_evidence(story, review)
    assert any(i.code == "skill_evidence" for i in issues)
    assert any(i.code == "move_evidence" for i in issues)


def test_eight_two_reference_scenes_resume_with_same_identity(tmp_path, monkeypatch):
    config = load_config("config/web.json")
    config["story_topic"] = "perseverance"
    monkeypatch.setenv("FIREFLY_BUDGET_LEDGER", str(tmp_path / "ledger.json"))
    photo = tmp_path / "dog.jpg"
    Image.new("RGB", (32, 32), "white").save(photo)
    calls = []
    monkeypatch.setattr(
        "firefly.scan.scan_yolo",
        lambda *a: Scan(
            species="dog", color="white", confidence=0.9, reason="TEST", ambiguous_color=False, bbox=[]
        ),
    )

    def text(self, instruction, kind, step, images=None):
        if kind is Appearance:
            return Appearance(
                species="dog",
                dominant_color="white",
                features=["black nose", "no visible accessories"],
                uncertainty="",
            )
        if kind is CharacterCheck:
            return CharacterCheck(
                passed=True,
                species_matches=True,
                color_matches=True,
                frame_count=1,
                consistent_features=True,
                poses_match_context=True,
                accessories_match=True,
                style_matches=True,
                notes="TEST",
            )
        if kind is SceneCheck:
            assert len(images) == 3 and images[0].name == "character.png" and images[1].parent.name == "pip"
            return SceneCheck(
                passed=True,
                main_identity=True,
                supporting_identity=True,
                only_allowed_cast=True,
                action_matches=True,
                style_matches=True,
                safe=True,
                notes="TEST",
            )

        if kind is SpriteCheck:
            return SpriteCheck(
                passed=True,
                species_matches=True,
                color_matches=True,
                frame_count=4,
                accessories_match=True,
                style_matches=True,
                single_row=True,
                consistent_features=True,
                poses_match_context=True,
                notes="TEST",
            )
        raise AssertionError(step)

    def image(self, instruction, destination, reference=None):
        calls.append(destination.name)
        if destination.name == "sprites.png":
            out = Image.new("RGB", (64, 16))
            for i, color in enumerate(["red", "green", "blue", "yellow"]):
                out.paste(Image.new("RGB", (16, 16), color), (i * 16, 0))
        else:
            out = Image.new("RGB", (24, 24), "white")
        if destination.parent.name == "illustrations":
            assert len(reference) == 2 and reference[1].parent.name == "pip"
            assert self.config["image"]["size"] == "1536x1024"
        out.save(destination)
        return {"provider": "TEST ONLY"}

    monkeypatch.setattr("firefly.providers.TextProvider.generate", text)
    monkeypatch.setattr("firefly.providers.ImageProvider.generate", image)
    monkeypatch.setattr(
        "firefly.pipeline.make_story",
        lambda scan, main, support, data, *a: fixture_story(main["id"], scan.color, "en", data),
    )
    monkeypatch.setattr(
        "firefly.pipeline.translate_story",
        lambda source, lang, data, *a: fixture_story("bobo", "white", lang, data),
    )
    ident = "b" * 24
    params = dict(
        config=config,
        instance_id=ident,
        personalization={"character_name": "Bông", "child": {"age": 6}, "topic_id": "perseverance"},
    )
    first = run_photo(photo, tmp_path / "out", stop_after="illustration_3", **params)
    assert first["status"] == "interrupted", first
    assert len(calls) == 6  # 2.5D painting, 3D main, four-frame sheet, three scenes; Pip reuses its 3D art.
    second = run_photo(photo, tmp_path / "out", stop_after="illustration_8", **params)
    assert second["status"] == "interrupted", second
    assert len(calls) == 11  # Painting, 3D main, four-frame sheet, eight scenes (no supporting portrait).
    book = tmp_path / "out" / f"book-{ident}"
    plan = json.loads((book / "scene-plan.json").read_text(encoding="utf8"))
    assert len(plan["pages"]) == 8 and plan["topic"]["id"] == "perseverance"
    assert Image.open(book / "character.gif").n_frames == 4
    assert len(list((book / "illustrations").glob("*.check.json"))) == 8
    params["instance_id"] = "c" * 24
    params["personalization"]["topic_id"] = "curiosity"
    another = run_photo(photo, tmp_path / "out", stop_after="character", **params)
    assert another["status"] == "interrupted"
    assert len(calls) == 11  # A new adventure keeps the already-approved painting and portrait.


def test_garden_friend_as_second_character_is_valid_only_for_another_species():
    data = world()
    story = fixture_story("bobo", "white", "en", data)
    friend = story.model_copy(update={"supporting_id": "lulu"})
    same = story.model_copy(update={"supporting_id": "bobo"})
    rabbit_helper_for_rabbit = fixture_story("mimi", "white", "en", data).model_copy(update={"supporting_id": "mimi"})
    assert not any(i.code == "roles" for i in validate_story(friend, data))
    assert any(i.code == "characters" for i in validate_story(same, data))
    assert any(i.code == "characters" for i in validate_story(rabbit_helper_for_rabbit, data))


def test_friend_art_is_reused_as_supporting_reference_without_purchase(tmp_path):
    from firefly.scenes import supporting_portrait

    class NoImages:
        def generate(self, *args, **kwargs):
            raise AssertionError("A garden friend with 3D art must not be generated again")

    actor = next(c for c in world()["characters"] if c["id"] == "nori")
    rel = supporting_portrait(actor, NoImages(), None, {}, tmp_path / "cache", tmp_path)
    assert rel == "cast/nori/character.png"
    with Image.open(tmp_path / rel) as portrait:
        assert portrait.mode == "RGB" and portrait.size == (512, 512)
    meta = json.loads((tmp_path / "cast/nori/character-meta.json").read_text(encoding="utf-8"))
    assert meta["provider"] == "authored_art"
