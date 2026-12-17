"""Only a rule of the brief, or a safety finding, may stop a book. This project's own rules are advice.

Stand-in services only: zero paid calls, no model-quality claim.
"""

import json

import pytest

from firefly.config import character, world
from firefly.content import checked_story, make_story, shorten_page
from firefly.demo import fixture_story
from firefly.models import Issue, Outline, Page, Review, Scan, Story
from firefly.validation import PROJECT_RULES, brief_breaks, validate_story


class Critic:
    """Passes every review; a repair answers with the next story in `repairs` (the last one is repeated)."""

    def __init__(self, *repairs, review=None):
        self.repairs, self.review, self.steps = list(repairs), review, []

    def generate(self, instruction, kind, step):
        self.steps.append(step)
        if kind is Review:
            return self.review(step) if self.review else Review(passed=True, issues=[], notes="STUB")
        return (self.repairs.pop(0) if len(self.repairs) > 1 else self.repairs[0]).model_copy(deep=True)


def record(folder):
    return json.loads((folder / "result.json").read_text(encoding="utf-8"))


def codes(issues):
    return {i.code for i in issues}


def two_slogans(story, data):
    story = story.model_copy(deep=True)
    slogan = character(story.main_id, data)["locales"][story.language]["slogan"]
    story.pages[7].segments[-1].speaker, story.pages[7].segments[-1].text = story.main_id, slogan
    return story


def test_a_repeated_slogan_and_a_changed_split_no_longer_stop_a_translation(tmp_path):
    data = world()
    source, good = fixture_story("mimi", "white", "en", data), fixture_story("mimi", "white", "vi", data)
    odd = two_slogans(good, data)
    assert codes(validate_story(odd, data, source)) <= PROJECT_RULES and validate_story(odd, data, source)
    kept = checked_story(odd, data, Critic(odd), tmp_path, 1, source, keep_unresolved=True)
    assert kept.pages[7].segments[-1].text == odd.pages[7].segments[-1].text
    result = record(tmp_path)
    # Kept, and honestly not marked as passed.
    assert not result["passed"] and result["available_for_review"] and result["stopped_by"] == []
    assert codes([Issue(**i) for i in result["issues"]]) <= PROJECT_RULES and result["extra_rounds"] == 0


def test_a_later_repair_cannot_turn_a_book_that_meets_the_brief_into_a_failed_one(tmp_path):
    data = world()
    good = fixture_story("mimi", "white", "en", data)
    broken = good.model_copy(deep=True)
    broken.pages[2].segments[0].text += " word" * 45

    def picky(step):
        return Review(passed=False, notes="STUB", issues=[
            Issue(code="style", page=1, detail="STUB wording", group="natural")])

    kept = checked_story(good, data, Critic(broken, review=picky), tmp_path, 1, keep_unresolved=True)
    assert kept.pages[2].text == good.pages[2].text
    result = record(tmp_path)
    assert result["available_for_review"] and result["version"] == "normalized-0.json" and result["repairs"] == 1


@pytest.mark.parametrize("rule", ["word_limit", "slogan", "areas", "four_parts", "banned_word"])
def test_the_rules_of_the_brief_still_stop_the_book(tmp_path, rule):
    data = world()
    story = fixture_story("mimi", "white", "en", data)
    if rule == "word_limit":
        story.pages[2].segments[0].text += " word" * 45
    elif rule == "slogan":
        slogan = character("mimi", data)["locales"]["en"]["slogan"]
        for page in story.pages:
            for segment in page.segments:
                segment.text = segment.text.replace(slogan, "Hello there!")
    elif rule == "areas":
        for page in story.pages:
            page.area_id = story.pages[0].area_id
    elif rule == "four_parts":
        for page in story.pages[6:]:
            page.part = "solution"
    else:
        story.pages[2].segments[0].text += " " + data["banned_words"]["en"][0]
    assert rule in codes(brief_breaks(validate_story(story, data)))

    class SamePage(Critic):
        def generate(self, instruction, kind, step):
            if kind is Page:
                return story.pages[2].model_copy(deep=True)
            return super().generate(instruction, kind, step)

    with pytest.raises(ValueError, match="quality checks failed after 3 repair rounds"):
        checked_story(story, data, SamePage(story), tmp_path, 1, keep_unresolved=True)
    result = record(tmp_path)
    assert rule in {i["code"] for i in result["stopped_by"]} and result["extra_rounds"] == 2
    assert not {i["code"] for i in result["stopped_by"]} & PROJECT_RULES


def test_a_safety_finding_of_the_critic_still_stops_the_book(tmp_path):
    data = world()
    story = fixture_story("mimi", "white", "en", data)

    def unsafe(step):
        return Review(passed=False, notes="STUB", issues=[
            Issue(code="unsafe", page=3, detail="STUB frightening", group="safety")])

    with pytest.raises(ValueError, match="quality checks failed"):
        checked_story(story, data, Critic(story, review=unsafe), tmp_path, 0, keep_unresolved=True)
    assert record(tmp_path)["stopped_by"][0]["code"] == "unsafe"


@pytest.mark.parametrize("same_page", [True, False])
def test_a_kept_draft_is_dropped_when_its_page_is_found_unsafe_later(tmp_path, same_page):
    data = world()
    first = fixture_story("mimi", "white", "en", data)
    later = first.model_copy(deep=True)
    if not same_page:
        later.pages[2].segments[0].text = "A quiet new page."

    def review(step):
        finding = (
            Issue(code="style", page=1, detail="STUB wording", group="natural")
            if step.endswith("_0")
            else Issue(code="unsafe", page=3, detail="STUB frightening", group="safety")
        )
        return Review(passed=False, notes="STUB", issues=[finding])

    def run():
        return checked_story(first, data, Critic(later, review=review), tmp_path, 1, keep_unresolved=True)

    if same_page:
        with pytest.raises(ValueError, match="quality checks failed"):
            run()
    else:
        assert run().pages[2].text == first.pages[2].text and record(tmp_path)["version"] == "normalized-0.json"


def test_four_parts_may_take_a_different_number_of_pages():
    data = world()
    story = fixture_story("mimi", "white", "en", data)
    story.pages[2].part = "beginning"  # three pages of beginning, one of problem
    assert codes(validate_story(story, data)) == {"part"} and not brief_breaks(validate_story(story, data))


def test_a_translation_takes_its_page_labels_from_the_english_source(tmp_path):
    data = world()
    source, vi = fixture_story("mimi", "white", "en", data), fixture_story("mimi", "white", "vi", data)
    vi.pages[4].area_id, vi.pages[4].skill_used_by = vi.pages[0].area_id, []
    kept = checked_story(vi, data, Critic(vi), tmp_path, 0, source)
    assert kept.pages[4].area_id == source.pages[4].area_id
    assert kept.pages[4].skill_used_by == source.pages[4].skill_used_by and record(tmp_path)["passed"]


def test_a_page_rewrite_with_other_segment_ids_is_one_failed_try(tmp_path):
    data = world()
    page = fixture_story("mimi", "white", "en", data).pages[2]
    good = page.model_copy(deep=True)
    page.segments[0].text += " word" * 45
    odd = good.model_copy(deep=True)
    odd.segments[0].id = "renamed"
    answers = [odd, good]

    class Writer:
        def generate(self, instruction, kind, step):
            return answers.pop(0)

    shorten_page(page, [character("mimi", data)], Writer(), tmp_path, "repair")
    assert page.text == good.text
    tries = json.loads((tmp_path / "repair.json").read_text(encoding="utf-8"))["tries"]
    assert tries[0]["rejected"] and "rejected" not in tries[1]


def test_an_outline_off_the_planned_route_is_used_when_it_visits_two_areas(tmp_path):
    data = world()
    source = fixture_story("mimi", "white", "en", data)
    planned = [p.area_id for p in source.pages]
    other = next(a["id"] for a in data["areas"] if a["id"] not in planned)
    data["story_theme"] = {"purpose": "STUB", "page_areas": [other] * 4 + planned[4:]}

    class Writer:
        def generate(self, instruction, kind, step):
            if kind is Outline:
                return Outline(title=source.title, pages=[
                    {**p.model_dump(exclude={"segments", "illustration_prompt", "pose", "expression"}), "beat": p.text}
                    for p in source.pages])
            if kind is Story:
                return source.model_copy(deep=True)
            return kind(passed=True, issues=[], notes="STUB", skill_evidence=[], move_evidence=[])

    scan = Scan(species="rabbit", color="white", confidence=0.9, reason="STUB", ambiguous_color=False, bbox=[])
    config = {"max_repairs": 1, "keep_unresolved_reviews": True}
    main, support = character(source.main_id, data), character(source.supporting_id, data)
    story = make_story(scan, main, support, data, Writer(), tmp_path, config)
    assert len({p.area_id for p in story.pages}) >= 2
    assert "story_route" in {i["code"] for i in record(tmp_path / "quality/en")["issues"]}
