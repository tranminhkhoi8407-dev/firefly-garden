from __future__ import annotations

import re

from .models import Issue, Story

# What this project checks on top of the brief. These findings still ask for a repair and stay in the report
# for a human, but they never stop a book: the brief asks for slogans that are said (not said once), for four
# parts in order (not two pages each), and leaves the area route, the skill label and the segment split to us.
PROJECT_RULES = frozenset(
    {
        "slogan_repeated",
        "slogan_in_narration",
        "part",
        "story_route",
        "skill_owner",
        "illustration",
        "segment_ids",
        "segment_alignment",
        "page_alignment",
    }
)
PARTS = ["beginning", "problem", "solution", "happy_ending"]


def brief_breaks(issues: list[Issue]) -> list[Issue]:
    """The code-checked findings that break a rule of the brief itself; only these may stop a book."""
    return [i for i in issues if i.code not in PROJECT_RULES]


def words(text: str) -> list[str]:
    return re.findall(r"\S+", text)


def validate_evidence(story, review):
    """Verify critic citations exist; their semantic meaning remains a fallible model judgment."""
    issues = []

    def cited(page, segment_id):
        return 1 <= page <= len(story.pages) and any(
            s.id == segment_id and s.text.strip() for s in story.pages[page - 1].segments
        )

    for cid in [story.main_id, story.supporting_id]:
        if not any(
            e.character_id == cid and e.effect.strip() and cited(e.page, e.segment_id)
            for e in review.skill_evidence
        ):
            issues.append(
                issue(
                    "skill_evidence", 0, f"No verifiable prose citation for {cid}'s skill and useful effect"
                )
            )
    for index, page in enumerate(story.pages):
        if index and page.area_id != story.pages[index - 1].area_id:
            if not any(
                e.page == page.number
                and 1 <= e.source_page <= page.number
                and e.reason_is_explicit
                and cited(e.source_page, e.segment_id)
                for e in review.move_evidence
            ):
                issues.append(
                    issue(
                        "move_evidence",
                        page.number,
                        "Cite the exact prose reason for this move; metadata alone is not evidence",
                    )
                )
    return issues


def issue(code, page, detail, group="requirements") -> Issue:
    return Issue(code=code, page=page, detail=detail, group=group)


def validate_story(story: Story, world: dict, source: Story | None = None) -> list[Issue]:
    issues = []
    language = story.language
    allowed_ids = {story.main_id, story.supporting_id}
    chars = {c["id"]: c for c in world["characters"]}
    areas = {a["id"] for a in world["areas"]}
    if story.main_id == story.supporting_id or not allowed_ids <= chars.keys():
        return [issue("characters", 0, "Exactly two distinct canonical character IDs required")]
    helper = chars[story.supporting_id]
    declared = (world.get("supporting_characters") or {}).get("ids", [])
    helper_ok = helper["role"] == "demo_supporting" or (
        helper["id"] in declared and helper["species"] != chars[story.main_id]["species"]
    )
    if chars[story.main_id]["role"] != "main" or not helper_ok:
        issues.append(issue("roles", 0, "Choose one main and one supporting friend of another species"))
    if story.species != chars[story.main_id]["species"] or story.color not in world["colors"]:
        issues.append(issue("identity", 0, "Main species/color does not match canonical input"))
    if language not in world["locale_rules"]:
        return issues + [issue("language", 0, "Unsupported locale")]
    if len(story.pages) != 8 or [p.number for p in story.pages] != list(range(1, 9)):
        issues.append(issue("page_count", 0, "Require eight sequential pages 1–8"))
    if len({p.area_id for p in story.pages}) < 2:
        issues.append(issue("areas", 0, "Visit at least two areas"))
    if list(dict.fromkeys(p.part for p in story.pages)) != PARTS:
        issues.append(issue("four_parts", 0, "Tell beginning, problem, solution and happy ending, in this order"))
    all_text = " ".join(p.text for p in story.pages)
    segment_ids = [s.id for p in story.pages for s in p.segments]
    if len(segment_ids) != len(set(segment_ids)):
        issues.append(issue("segment_ids", 0, "Segment IDs must be globally unique"))
    for cid in allowed_ids:
        slogan = chars[cid]["locales"][language]["slogan"]
        spoken = sum(s.speaker == cid and slogan in s.text for p in story.pages for s in p.segments)
        if not spoken:
            issues.append(issue("slogan", 0, f"{cid} must say exact canonical slogan in its own dialogue"))
        elif spoken > 1:
            issues.append(
                issue("slogan_repeated", 0, f"{cid} says the slogan {spoken} times; keep exactly one line")
            )
        if any(s.speaker == "narrator" and slogan in s.text for p in story.pages for s in p.segments):
            issues.append(
                issue(
                    "slogan_in_narration",
                    0,
                    f"Narration repeats {cid}'s slogan; keep it only in {cid}'s own dialogue segment",
                )
            )
        if not any(cid in p.skill_used_by for p in story.pages):
            issues.append(
                issue("skill", 0, f"{cid} has no marked skill use; semantic review must check prose")
            )
        if chars[cid]["locales"][language]["name"] not in all_text:
            issues.append(
                issue(
                    "canonical_name",
                    0,
                    f"Missing canonical species-before-name for {cid}",
                    "accurate_consistent",
                )
            )
    for c in world["characters"]:
        if c["id"] not in allowed_ids:
            if re.search(r"(?<!\w)" + re.escape(c["given_name"]) + r"(?!\w)", all_text, re.I):
                issues.append(issue("extra_character", 0, f"Unexpected character {c['id']}"))
    for idx, page in enumerate(story.pages):
        n = page.number
        if language == "en" and len(words(page.text)) > 40:
            issues.append(issue("word_limit", n, f"{len(words(page.text))} words; maximum 40"))
        if not page.segments or not page.text.strip():
            issues.append(issue("empty_page", n, "Page has no text"))
        if any(s.speaker not in allowed_ids | {"narrator"} for s in page.segments):
            issues.append(issue("speaker", n, "An unconfigured speaker appears"))
        if not set(page.skill_used_by) <= allowed_ids:
            issues.append(issue("skill_owner", n, "Unexpected skill owner"))
        expected = [
            "beginning",
            "beginning",
            "problem",
            "problem",
            "solution",
            "solution",
            "happy_ending",
            "happy_ending",
        ]
        if idx < 8 and page.part != expected[idx]:
            issues.append(issue("part", n, f"Expected {expected[idx]}"))
        if page.area_id not in areas:
            issues.append(issue("area_id", n, "Unknown area"))
        planned = world.get("story_theme", {}).get("page_areas")
        if planned and idx < len(planned) and page.area_id != planned[idx]:
            issues.append(
                issue(
                    "story_route", n, f"Keep this page in {planned[idx]} and make the prose/props consistent"
                )
            )
        if idx > 0 and page.area_id != story.pages[idx - 1].area_id and not page.move_reason.strip():
            issues.append(issue("move_reason", n, "Area change needs a reason in metadata AND prose"))
        if not page.illustration_prompt.strip() or not page.pose.strip() or not page.expression.strip():
            issues.append(issue("illustration", n, "Page prompt, pose and expression required"))
        normalized = page.text.casefold()
        for banned in world["banned_words"][language]:
            if re.search(r"(?<!\w)" + re.escape(banned.casefold()) + r"(?!\w)", normalized):
                issues.append(issue("banned_word", n, f"Banned phrase: {banned}", "safety"))
        if language == "es-ES":
            if page.text.count("!") != page.text.count("¡") or page.text.count("?") != page.text.count("¿"):
                issues.append(
                    issue(
                        "punctuation",
                        n,
                        "Spanish opening/closing punctuation mismatch",
                        "accurate_consistent",
                    )
                )
        # "?!" is one punctuation group; only the first mark needs the space.
        if language == "fr-FR" and re.search(r"[^\s!?][!?;:]", page.text):
            issues.append(
                issue("punctuation", n, "French punctuation needs a preceding space", "accurate_consistent")
            )
        for cid in allowed_ids:
            loc = chars[cid]["locales"][language]
            # An isolated given name must have its species noun directly before it.
            for match in re.finditer(r"(?<!\w)" + re.escape(chars[cid]["given_name"]) + r"(?!\w)", page.text):
                prefix = page.text[: match.start()].rstrip()
                if not prefix.endswith(loc["species_noun"]):
                    issues.append(
                        issue(
                            "species_before_name",
                            n,
                            f"Use {loc['name']} rather than a bare given name",
                            "accurate_consistent",
                        )
                    )
    if source:
        if (
            story.main_id != source.main_id
            or story.supporting_id != source.supporting_id
            or story.species != source.species
            or story.color != source.color
        ):
            issues.append(issue("source_identity", 0, "Translation changed source identity", "faithful"))
        if len(story.pages) != len(source.pages):
            issues.append(issue("translation_pages", 0, "Page count differs from source", "faithful"))
        for original, translated in zip(source.pages, story.pages):
            if (original.number, original.area_id, original.part, original.skill_used_by) != (
                translated.number,
                translated.area_id,
                translated.part,
                translated.skill_used_by,
            ):
                issues.append(
                    issue(
                        "page_alignment", translated.number, "Page structure differs from source", "faithful"
                    )
                )
            if [(s.id, s.speaker) for s in original.segments] != [
                (s.id, s.speaker) for s in translated.segments
            ]:
                issues.append(
                    issue(
                        "segment_alignment",
                        translated.number,
                        "Narration/dialogue IDs or speakers changed",
                        "faithful",
                    )
                )
    return issues
