from firefly.config import world
from firefly.content import checked_story, translate_story
from firefly.demo import fixture_story
from firefly.models import BackTranslation, Issue, Review
from firefly.pronunciation import map_measured_words, prepare
from firefly.validation import validate_story


def test_all_fixture_structures():
    w = world()
    for cid in ["mimi", "nori", "bobo", "lulu", "tilo"]:
        source = fixture_story(cid, "white", "en", w)
        assert validate_story(source, w) == []
        for lang in ["vi", "fr-FR", "es-ES"]:
            assert validate_story(fixture_story(cid, "white", lang, w), w, source) == []


def test_rejects_structural_corruption():
    w = world()
    s = fixture_story("mimi", "white", "en", w)
    s.pages[0].segments[0].text += " " + "word " * 42
    s.pages[3].segments[0].speaker = "intruder"
    s.pages[2].move_reason = ""
    codes = {i.code for i in validate_story(s, w)}
    assert {"word_limit", "speaker", "move_reason"} <= codes


def test_repair_keeps_before_after_and_rechecks(tmp_path):
    w = world()
    s = fixture_story("mimi", "white", "en", w)

    class Stub:
        calls = 0

        def generate(self, instruction, kind, step):
            self.calls += 1
            if kind is Review:
                return Review(
                    passed=self.calls > 1,
                    issues=[]
                    if self.calls > 1
                    else [
                        Issue(
                            code="causality",
                            page=5,
                            detail="skill must cause retrieval",
                            group="requirements",
                        )
                    ],
                    notes="test critic",
                )
            return s.model_copy(deep=True)

    provider = Stub()
    checked_story(s, w, provider, tmp_path, 2)
    assert provider.calls == 3
    assert (tmp_path / "version-0.json").exists() and (tmp_path / "version-1.json").exists()
    assert "true" in (tmp_path / "result.json").read_text(encoding="utf-8")


def test_pronunciation_boundaries_and_measured_mapping():
    text = "Rabbit Mimi, meet Mimic at Flower Meadow."
    spoken = prepare(text, "en", world())
    assert "Mee-mee," in spoken.text and "Mimic" in spoken.text
    assert text == "Rabbit Mimi, meet Mimic at Flower Meadow."
    measured = [
        {"word": token, "start": i * 0.3, "end": i * 0.3 + 0.2} for i, token in enumerate(spoken.tokens)
    ]
    mapped, coverage = map_measured_words(spoken, measured)
    assert coverage == 1 and mapped[1]["word"] == "Mimi,"
    assert mapped[1]["start"] == 0.3


def test_unmatched_speech_never_gets_fake_timestamps():
    spoken = prepare("Rabbit Mimi found a ribbon.", "en", world())
    measured = [{"word": "unrelated", "start": 0.2, "end": 0.8}]
    mapped, coverage = map_measured_words(spoken, measured)
    assert not mapped and coverage == 0


def test_translation_normalizes_source_identity_before_review(tmp_path):
    w = world()
    source = fixture_story("mimi", "white", "en", w)
    correct = fixture_story("mimi", "white", "vi", w)
    wrong = correct.model_copy(deep=True)
    wrong.color = "brown"

    class Stub:
        def generate(self, instruction, kind, step):
            if kind is Review:
                return Review(
                    passed=True, issues=[], notes="The deterministic source gate must still reject."
                )
            return correct.model_copy(deep=True)

    result = checked_story(wrong, w, Stub(), tmp_path, 1, source)
    assert result.color == source.color
    assert '"brown"' in (tmp_path / "version-0.json").read_text(encoding="utf8")
    assert '"white"' in (tmp_path / "normalized-0.json").read_text(encoding="utf8")


def test_back_translation_labels_target_locale_and_keeps_diagnostic(tmp_path):
    import pytest

    w = world()
    source = fixture_story("mimi", "white", "en", w)
    translated = fixture_story("mimi", "white", "fr-FR", w)

    class Stub:
        def generate(self, instruction, kind, step):
            if kind is BackTranslation:
                assert 'exactly "fr-FR"' in instruction
                return BackTranslation(language="en", pages=[p.text for p in source.pages], differences=[])
            return translated

    config = {"bonuses": {"translation_review": False, "back_translation": True}}
    with pytest.raises(ValueError, match="target locale label"):
        translate_story(source, "fr-FR", w, Stub(), tmp_path, config)
    # Preserve an invalid response for review instead of discarding a billed result.
    assert (tmp_path / "back-translation/fr-FR.json").exists()
    with pytest.raises(ValueError):
        BackTranslation(language="fr-FR", pages=["only one page"], differences=[])


def test_word_repair_changes_only_flagged_page(tmp_path):
    from firefly.models import Page

    w = world()
    story = fixture_story("mimi", "white", "en", w)
    expected = story.model_copy(deep=True)
    story.pages[2].segments[0].text += " extra" * 45

    class Stub:
        def generate(self, instruction, kind, step):
            if kind is Review:
                return Review(passed=True, issues=[], notes="TEST ONLY")
            assert kind is Page and step == "repair_en_1_page_3"
            return expected.pages[2].model_copy(deep=True)

    result = checked_story(story, w, Stub(), tmp_path, 2)
    assert result == expected
    assert (tmp_path / "version-1.json").exists()


def test_translation_canonical_slogans_and_identity_are_code_owned(tmp_path):
    w = world()
    source = fixture_story("mimi", "white", "en", w)
    translated = fixture_story("mimi", "white", "fr-FR", w)
    translated.species, translated.color = "lapin", "blanc"
    source_segments = {s.id: s for p in source.pages for s in p.segments}
    for page in translated.pages:
        for segment in page.segments:
            original = source_segments[segment.id]
            if segment.speaker != "narrator":
                actor = next(c for c in w["characters"] if c["id"] == segment.speaker)
                if original.text == actor["locales"]["en"]["slogan"]:
                    segment.text = "A literal translation must be replaced."

    class Stub:
        def generate(self, instruction, kind, step):
            assert kind is Review and "approved short adaptations" in instruction
            return Review(passed=True, issues=[], notes="TEST ONLY")

    result = checked_story(translated, w, Stub(), tmp_path, 0, source)
    assert result == fixture_story("mimi", "white", "fr-FR", w)


def test_translation_repair_that_returns_english_source_is_rejected(tmp_path):
    w = world()
    source = fixture_story("mimi", "white", "en", w)
    vi = fixture_story("mimi", "white", "vi", w)
    reviews = [Review(passed=False, issues=[Issue(code="natural-phrase", page=1, detail="TEST ONLY",
                                                  group="natural")], notes="TEST ONLY"),
               Review(passed=True, issues=[], notes="TEST ONLY")]
    prompts = []

    class Stub:
        def generate(self, instruction, kind, step):
            if kind is Review:
                return reviews.pop(0)
            prompts.append(instruction)
            return source.model_copy(deep=True)  # The repair wrongly answers with the English source.

    result = checked_story(vi.model_copy(deep=True), w, Stub(), tmp_path, 2, source)
    assert result.language == "vi" and result == vi
    assert (tmp_path / "rejected-repair-1.json").exists()
    assert 'keep "language": "vi"' in prompts[0] and "never return or copy it" in prompts[0]


def test_repeated_english_slogan_is_cut_from_the_extra_line():
    from firefly.content import dedupe_slogans

    w = world()
    story = fixture_story("mimi", "white", "en", w)
    slogan = next(c for c in w["characters"] if c["id"] == "mimi")["locales"]["en"]["slogan"]
    lines = [s for p in story.pages for s in p.segments if s.speaker == "mimi" and slogan in s.text]
    assert len(lines) == 1
    extra = next(s for p in story.pages for s in p.segments if s.speaker == "narrator")
    extra.speaker, extra.text = "mimi", f"{slogan} Maybe I can make a little light here."
    dedupe_slogans(story, w, ["mimi", "pip"])
    assert extra.text == "Maybe I can make a little light here."
    assert sum(slogan in s.text for p in story.pages for s in p.segments if s.speaker == "mimi") == 1


def test_french_spaced_punctuation_does_not_lower_word_coverage():
    spoken = prepare("On essaie !", "fr-FR", world())
    measured = [{"word": "On", "start": 0.1, "end": 0.3}, {"word": "essaie", "start": 0.3, "end": 0.8}]
    mapped, coverage = map_measured_words(spoken, measured)
    assert coverage == 1 and [m["word"] for m in mapped] == ["On", "essaie"]


def _long_page_stub(expected, long_page, short_after: int):
    """Critic always passes; page rewrites stay too long until the given rewrite number."""
    from firefly.models import Page

    class Stub:
        steps: list[str] = []
        instructions: list[str] = []

        def generate(self, instruction, kind, step):
            if kind is Review:
                self.steps.append(step)
                return Review(passed=True, issues=[], notes="TEST ONLY")
            assert kind is Page
            self.steps.append(step)
            self.instructions.append(instruction)
            n = sum(1 for s in self.steps if "_page_" in s)
            return (expected if short_after and n >= short_after else long_page).model_copy(deep=True)

    return Stub()


def _story_with_long_page_3():
    w = world()
    story = fixture_story("mimi", "white", "en", w)
    expected = story.model_copy(deep=True)
    story.pages[2].segments[0].text += " extra" * 27  # 46 words, like the rabbit page in the full run
    return w, story, expected


def test_overlong_page_is_retried_with_its_word_count(tmp_path):
    import json

    w, story, expected = _story_with_long_page_3()
    still_long = story.pages[2].model_copy(deep=True)
    stub = _long_page_stub(expected.pages[2], still_long, short_after=2)
    result = checked_story(story, w, stub, tmp_path, 2)
    assert result == expected
    page_steps = [s for s in stub.steps if "_page_" in s]
    assert page_steps == ["repair_en_1_page_3", "repair_en_1_page_3_try_2"]
    count = len(still_long.text.split())
    assert f"has {count} words" in stub.instructions[0] and f"Cut at least {count - 28} words" in stub.instructions[0]
    assert f"still had {count} words" in stub.instructions[1]
    log = json.loads((tmp_path / "repair_en_1_page_3.json").read_text(encoding="utf-8"))
    assert log["words_before"] == count and log["words_kept"] <= 40 and len(log["tries"]) == 2
    assert json.loads((tmp_path / "result.json").read_text(encoding="utf-8"))["repairs"] == 1


def test_one_extra_shortening_round_when_only_length_is_left(tmp_path):
    import json

    w, story, expected = _story_with_long_page_3()
    stub = _long_page_stub(expected.pages[2], story.pages[2], short_after=1)
    result = checked_story(story, w, stub, tmp_path, 0)  # no ordinary repair round left
    assert result == expected
    record = json.loads((tmp_path / "result.json").read_text(encoding="utf-8"))
    assert record["passed"] and record["repairs"] == 1 and record["extra_shortening_round"]


def test_page_that_stays_too_long_still_stops_the_book(tmp_path):
    import json

    import pytest

    w, story, _ = _story_with_long_page_3()
    stub = _long_page_stub(story.pages[2], story.pages[2], short_after=0)
    with pytest.raises(ValueError, match="failed after 2 repair rounds"):
        checked_story(story, w, stub, tmp_path, 1)
    record = json.loads((tmp_path / "result.json").read_text(encoding="utf-8"))
    assert not record["passed"] and record["extra_shortening_round"]
    assert [i["code"] for i in record["issues"]] == ["word_limit"]
    assert sum("_page_" in s for s in stub.steps) == 6  # two rounds x three code-checked rewrites
