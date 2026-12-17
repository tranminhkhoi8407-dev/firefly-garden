from __future__ import annotations

import itertools
import re
import shutil
import uuid
from pathlib import Path

from .art import art_variables
from .config import character
from .models import BackTranslation, Issue, Outline, Page, Review, Scan, Story, StoryReview
from .providers import TextProvider, prompt
from .storage import write_json
from .validation import brief_breaks, validate_evidence, validate_story, words

MAX_EN_WORDS = 40  # the brief's hard limit per page (validation.py enforces it)
PAGE_TARGET_WORDS = 28  # what a page rewrite aims for, well under the limit
EXTRA_BRIEF_ROUNDS = 2  # repair rounds added after max_repairs while no draft meets the brief yet
PAGE_SHORTEN_TRIES = 3  # code-checked rewrites of one page inside one repair round


def scan_photo(path: Path, provider: TextProvider, world: dict, threshold: float) -> Scan:
    scan = provider.generate(
        prompt("scan", species=world["species"], colors=world["colors"]), Scan, "scan_api", [path]
    )
    if scan.species not in world["species"] or scan.confidence < threshold:
        return Scan(
            species="unknown",
            color=None,
            confidence=scan.confidence,
            reason=scan.reason,
            ambiguous_color=scan.ambiguous_color,
            bbox=[],
        )
    if scan.color not in world["colors"]:
        raise ValueError("Scan returned a color outside the configured five-color palette")
    if scan.bbox and (
        len(scan.bbox) != 4
        or not all(0 <= v <= 1 for v in scan.bbox)
        or scan.bbox[0] >= scan.bbox[2]
        or scan.bbox[1] >= scan.bbox[3]
    ):
        raise ValueError("Invalid scan bounding box")
    return scan


def story_characters(scan: Scan, world: dict, input_hash: str) -> tuple[dict, dict]:
    main = next(c for c in world["characters"] if c["role"] == "main" and c["species"] == scan.species)
    theme = world.get("story_theme", {})
    chars = {c["id"]: c for c in world["characters"]}
    # Supporting character: one of the declared supporting characters (the five garden friends, all with
    # 3D art), never of the photo animal's species; the topic lists them in the order whose skill fits best.
    declared = world["supporting_characters"]["ids"]
    candidates = [
        chars[i] for i in declared if i in chars and i != main["id"] and chars[i]["species"] != main["species"]
    ]
    for helper in theme.get("helper_ids", []):
        friend = next((c for c in candidates if c["id"] == helper), None)
        if friend:
            return main, friend
    return main, candidates[int(input_hash[:8], 16) % len(candidates)]


def checked_story(
    story: Story,
    world: dict,
    provider: TextProvider,
    folder: Path,
    max_repairs: int,
    source: Story | None = None,
    keep_unresolved: bool = False,
) -> Story:
    folder.mkdir(parents=True, exist_ok=True)
    previous = [file for file in folder.glob("*.json") if file.is_file()]
    if previous:
        archive = folder / "attempts" / uuid.uuid4().hex
        archive.mkdir(parents=True)
        for file in previous:
            shutil.copy2(file, archive / file.name)
            file.unlink()
    # A translation may initially contain a wrong identity. Its repair target is
    # the English source, not the erroneous first translation.
    expected = source or story
    identity = (story.language, expected.main_id, expected.supporting_id, expected.species, expected.color)
    last_round = max_repairs
    extra_rounds = 0
    # The best draft that already meets the brief. A later repair (for wording, or for one of this project's own
    # rules) can break a page again; it may never turn a book that meets the brief into a failed one.
    best: dict | None = None
    for round_no in itertools.count():
        write_json(folder / f"version-{round_no}.json", story.model_dump())

        # Enforce only the exact configured name form, without deleting or inventing story events.
        # Keep both the raw model version and normalized version for review.
        def canonical_names(value):
            for cid in [expected.main_id, expected.supporting_id]:
                actor = character(cid, world)
                noun = actor["locales"][story.language]["species_noun"]
                full = actor["locales"][story.language]["name"]
                pattern = re.compile(
                    r"(?<!\w)(?:" + re.escape(noun) + r"\s+)?" + re.escape(actor["given_name"]) + r"(?!\w)",
                    re.I,
                )
                value = pattern.sub(lambda match: full, value)
            return value

        story = story.model_copy(deep=True)
        if source:
            # Identity is code-owned translation metadata, never translated prose.
            story.main_id, story.supporting_id = source.main_id, source.supporting_id
            story.species, story.color = source.species, source.color
            if len(story.pages) == len(source.pages):
                for page, original_page in zip(story.pages, source.pages):
                    page.number, page.area_id = original_page.number, original_page.area_id
                    page.part, page.skill_used_by = original_page.part, list(original_page.skill_used_by)
        story.title = canonical_names(story.title)
        for page in story.pages:
            for segment in page.segments:
                segment.text = canonical_names(segment.text)
                if source:
                    original = next((s for p in source.pages for s in p.segments if s.id == segment.id), None)
                    if (
                        original
                        and original.speaker == segment.speaker
                        and segment.speaker in {source.main_id, source.supporting_id}
                    ):
                        actor = character(segment.speaker, world)
                        if original.text.strip() == actor["locales"][source.language]["slogan"]:
                            segment.text = actor["locales"][story.language]["slogan"]
        if not source:
            dedupe_slogans(story, world, [expected.main_id, expected.supporting_id])
        write_json(folder / f"normalized-{round_no}.json", story.model_dump())
        deterministic = validate_story(story, world, source)
        if (story.language, story.main_id, story.supporting_id, story.species, story.color) != identity:
            deterministic.append(
                Issue(
                    code="immutable_identity",
                    page=0,
                    detail=f"Restore locale/main/support/species/color: {identity}",
                    group="accurate_consistent",
                )
            )
        instruction = (
            prompt(
                "translation_review",
                characters=[character(expected.main_id, world), character(expected.supporting_id, world)],
                rules=world["locale_rules"][story.language],
                source=source.model_dump(),
                story=story.model_dump(),
            )
            if source
            else prompt(
                "review",
                story=story.model_dump(),
                characters=[character(expected.main_id, world), character(expected.supporting_id, world)],
                identity={"species": expected.species, "color": expected.color},
                areas=world["areas"],
            )
        )
        evidence_required = source is None and bool(world.get("story_theme"))
        if evidence_required:
            instruction += (
                "\nReturn skill_evidence for BOTH characters: character_id, page, segment_id of the actual "
                "prose showing that skill, and its useful effect on the problem. Do not cite a slogan alone. "
                "Return move_evidence for EVERY area change: page (destination page), source_page (the "
                "page containing the explanation, which may be an earlier plan), segment_id of prose "
                "explaining the reason, reason_is_explicit. Never invent evidence from metadata; missing "
                "evidence must produce an issue. A reason already stated on an earlier page is valid. Topic: "
                + str(world["story_theme"])
            )
        review = provider.generate(
            instruction, StoryReview if evidence_required else Review, f"review_{story.language}_{round_no}"
        )
        issues = (
            deterministic + review.issues + (validate_evidence(story, review) if evidence_required else [])
        )
        # An internally contradictory critic never silently passes.
        passed = not issues and review.passed
        evidence = {
            "round": round_no,
            "passed": passed,
            "deterministic_issues": [i.model_dump() for i in deterministic],
            "semantic_review": review.model_dump(),
            "kind": "live_review",
        }
        if evidence_required:
            segments = {s.id: s.text for p in story.pages for s in p.segments}
            evidence["prose_citations"] = {
                "skills": [
                    {**e.model_dump(), "source_text": segments.get(e.segment_id)}
                    for e in review.skill_evidence
                ],
                "moves": [
                    {**e.model_dump(), "source_text": segments.get(e.segment_id)}
                    for e in review.move_evidence
                ],
            }
        write_json(folder / f"review-{round_no}.json", evidence)
        if passed:
            write_json(
                folder / "result.json",
                {
                    "passed": True,
                    "repairs": round_no,
                    "version": f"normalized-{round_no}.json",
                    "raw_version": f"version-{round_no}.json",
                    "review": f"review-{round_no}.json",
                    "extra_rounds": extra_rounds,
                },
            )
            return story
        # Only a rule of the brief (pages, words, slogans, names, banned words) or a safety finding stops a book.
        # The project's own rules and the critic's other findings keep a readable, honestly flagged draft.
        stops = brief_breaks(deterministic) + [i for i in issues if i.group == "safety" and i not in deterministic]
        for flagged in (i.page for i in issues if i.group == "safety"):
            # A critic can miss an unsafe page once and catch it later: a kept draft with the same page goes too.
            if best and (
                not 1 <= flagged <= min(len(story.pages), len(best["story"].pages))
                or story.pages[flagged - 1].text == best["story"].pages[flagged - 1].text
            ):
                best = None
        if not stops and (best is None or len(issues) <= len(best["issues"])):
            best = {"round": round_no, "story": story.model_copy(deep=True), "issues": issues, "review": review.passed}
        word_only = story.language == "en" and bool(issues) and all(i.code == "word_limit" for i in issues)
        if round_no == last_round and best is None and extra_rounds < EXTRA_BRIEF_ROUNDS:
            # No draft meets the brief yet: more rounds before giving up. The rules stay the same.
            extra_rounds += 1
            last_round += 1
        if extra_rounds and story.language == "en" and stops and all(i.code == "word_limit" for i in stops):
            word_only = True  # spend an extra round on the overlong pages only, not on a full rewrite
        if round_no == last_round:
            keep = keep_unresolved and best is not None
            kept = best if keep else {"round": round_no, "story": story, "issues": issues, "review": review.passed}
            write_json(
                folder / "result.json",
                {
                    "passed": False,
                    "available_for_review": keep,
                    "repairs": round_no,
                    "version": f"normalized-{kept['round']}.json",
                    "raw_version": f"version-{kept['round']}.json",
                    "review": f"review-{kept['round']}.json",
                    "issues": [i.model_dump() for i in kept["issues"]],
                    # What stopped the book; empty when a draft that meets the brief was kept.
                    "stopped_by": [] if keep else [i.model_dump() for i in (stops or issues)],
                    "review_passed": kept["review"],
                    "extra_rounds": extra_rounds,
                },
            )
            if keep:
                return kept["story"]
            raise ValueError(
                f"{story.language} quality checks failed after {round_no} repair rounds; see {folder.name}/result.json"
            )
        serialized = [i.model_dump() for i in issues] or [
            {"code": "critic_rejected", "detail": review.notes, "page": 0}
        ]
        if word_only:
            # Rewriting the full eight-page object often repeats an overlong page.
            # Repair only the flagged pages with a small context, then recheck the full story.
            cast = [character(expected.main_id, world), character(expected.supporting_id, world)]
            for number in sorted({i.page for i in issues if i.code == "word_limit"}):
                shorten_page(story.pages[number - 1], cast, provider, folder, f"repair_en_{round_no + 1}_page_{number}")
            continue
        instruction = prompt("repair", issues=serialized, world=world, story=story.model_dump())
        if source:
            instruction += (
                f"\nReturn the corrected {story.language} translation: keep \"language\": \"{story.language}\" and "
                f"write every title and segment in {story.language}. The English SOURCE below is only a meaning "
                "reference; never return or copy it.\nSOURCE:\n" + source.model_dump_json()
            )
        repaired = provider.generate(instruction, Story, f"repair_{story.language}_{round_no + 1}")
        if source and copies_source(repaired, source, story.language):
            # A repair that answers with the English source would erase the translation. Keep the
            # previous translation; this round still counts toward the limit.
            write_json(folder / f"rejected-repair-{round_no + 1}.json", repaired.model_dump())
            continue
        story = repaired
    raise AssertionError("unreachable")


def shorten_page(page: Page, cast: list[dict], provider: TextProvider, folder: Path, step: str) -> None:
    """Rewrite one overlong English page, telling the model exactly how many words to cut.

    Words are counted by code after every rewrite. A rewrite that is still over the limit is sent back
    with its own count, up to PAGE_SHORTEN_TRIES times. Only segment text may change: the segment IDs and
    speakers (and so the outline, pictures and voices) stay as they are. The shortest rewrite is kept,
    and the full story is then checked again by the caller, critic included.
    """
    original_count = len(words(page.text))
    best, best_count, tries = None, original_count, []
    for attempt in range(PAGE_SHORTEN_TRIES):
        current = best or page
        count = len(words(current.text))
        feedback = (
            ""
            if attempt == 0
            else f"Your last rewrite still had {tries[-1]['words']} words, over the hard maximum of "
            f"{MAX_EN_WORDS}. Cut harder this time: drop a whole descriptive clause, not single words."
        )
        replacement = provider.generate(
            prompt(
                "repair_page",
                page=current.model_dump(),
                characters=cast,
                words=str(count),
                cut=str(max(count - PAGE_TARGET_WORDS, 1)),
                target=str(PAGE_TARGET_WORDS),
                maximum=str(MAX_EN_WORDS),
                feedback=feedback,
            ),
            Page,
            step if attempt == 0 else f"{step}_try_{attempt + 1}",
        )
        # Keep the outline/illustration/speaker contract; accept only the revised prose.
        if [(s.id, s.speaker) for s in replacement.segments] != [(s.id, s.speaker) for s in page.segments]:
            # Not usable, but no reason to lose the book: it counts as one failed try.
            tries.append({"attempt": attempt + 1, "words": count, "rejected": "segment IDs or speakers changed"})
            continue
        new_count = len(words(" ".join(s.text for s in replacement.segments)))
        tries.append({"attempt": attempt + 1, "words": new_count})
        if new_count < best_count:
            best = page.model_copy(update={"segments": replacement.segments}, deep=True)
            best_count = new_count
        if best_count <= MAX_EN_WORDS:
            break
    write_json(
        folder / f"{step}.json",
        {"page": page.number, "words_before": original_count, "tries": tries, "words_kept": best_count},
    )
    if best is not None:
        page.segments = best.segments


def dedupe_slogans(story: Story, world: dict, cast_ids: list[str]) -> None:
    """Each character says the slogan once (English draft). Keep the line that is only the slogan.

    A repair sometimes adds the slogan to another line. Later copies are cut out of that line; a line that
    held nothing else is removed. Nothing new is written, so the story's events stay the model's own.
    """
    for cid in cast_ids:
        slogan = character(cid, world)["locales"][story.language]["slogan"]
        lines = [(p, s) for p in story.pages for s in p.segments if s.speaker == cid and slogan in s.text]
        if len(lines) < 2:
            continue
        keep = next(((p, s) for p, s in lines if s.text.strip() == slogan), lines[0])
        for page, segment in lines:
            if segment is keep[1]:
                continue
            rest = re.sub(r"\s{2,}", " ", segment.text.replace(slogan, " ")).strip(" ,;")
            if any(ch.isalnum() for ch in rest):
                segment.text = rest[0].upper() + rest[1:]
            elif len(page.segments) > 1:
                page.segments.remove(segment)
            else:
                segment.text = slogan  # A page keeps at least one segment; validation reports the repeat.


def copies_source(candidate: Story, source: Story, language: str) -> bool:
    """True when a translation repair came back in the source language instead of the target."""
    if candidate.language != language:
        return True
    original = {s.id: s.text.strip() for p in source.pages for s in p.segments}
    texts = [(s.id, s.text.strip()) for p in candidate.pages for s in p.segments]
    copied = sum(1 for sid, text in texts if text and original.get(sid) == text)
    return bool(texts) and copied / len(texts) > 0.5


def make_story(
    scan: Scan, main: dict, support: dict, world: dict, provider: TextProvider, folder: Path, config: dict
) -> Story:
    common = dict(
        characters=[main, support],
        areas=world["areas"],
        species=scan.species,
        color=scan.color,
        reader_age=world.get("reader", {}).get("age", 6),
        theme=world.get("story_theme", {"purpose": "Cooperation through the two configured skills"}),
        style=art_variables(True)["style"],
        identity={
            "main_id": main["id"],
            "supporting_id": support["id"],
            "language": "en",
            "species": scan.species,
            "color": scan.color,
        },
    )
    route = world.get("story_theme", {}).get("page_areas")
    if route:
        common["areas"] = [a for a in world["areas"] if a["id"] in route]
    outline = provider.generate(
        prompt("outline", location=world["location"]["en"], **common), Outline, "outline_api"
    )
    if route:
        for attempt in range(config["max_repairs"] + 1):
            valid = [p.number for p in outline.pages] == list(range(1, 9)) and [
                p.area_id for p in outline.pages
            ] == route
            write_json(folder / f"outline-attempt-{attempt}.json", outline.model_dump())
            if valid:
                break
            if attempt == config["max_repairs"]:
                # The route is this project's own plan. The brief asks for two areas, so an outline that visits
                # at least two known ones is used as it is.
                visited = {p.area_id for p in outline.pages}
                if [p.number for p in outline.pages] == list(range(1, 9)) and 2 <= len(visited) == len(
                    visited & {a["id"] for a in world["areas"]}
                ):
                    break
                raise ValueError("Outline must plan eight pages in at least two areas of the location")
            outline = provider.generate(
                prompt("outline", location=world["location"]["en"], **common)
                + "\nRepair this outline; follow page_areas EXACTLY while keeping a coherent story: "
                + outline.model_dump_json(),
                Outline,
                f"outline_repair_{attempt + 1}",
            )
    write_json(folder / "outline.json", outline.model_dump())
    story = provider.generate(prompt("story", outline=outline.model_dump(), **common), Story, "story_api")
    if (story.main_id, story.supporting_id, story.species, story.color, story.language) != (
        main["id"],
        support["id"],
        scan.species,
        scan.color,
        "en",
    ):
        raise ValueError("Generated story changed the input identity or locale")
    return checked_story(
        story,
        world,
        provider,
        folder / "quality/en",
        config["max_repairs"],
        keep_unresolved=config.get("keep_unresolved_reviews", True),
    )


def translate_story(
    source: Story, lang: str, world: dict, provider: TextProvider, folder: Path, config: dict
) -> Story:
    chars = [character(source.main_id, world), character(source.supporting_id, world)]
    story = provider.generate(
        prompt(
            "translate",
            language=lang,
            story=source.model_dump(),
            characters=chars,
            areas=world["areas"],
            rules=world["locale_rules"][lang],
        ),
        Story,
        f"translate_{lang}",
    )
    if story.language != lang:
        raise ValueError("Translation returned the wrong locale")
    if config["bonuses"]["translation_review"]:
        story = checked_story(
            story,
            world,
            provider,
            folder / f"quality/{lang}",
            config["max_repairs"],
            source,
            keep_unresolved=config.get("keep_unresolved_reviews", True),
        )
    else:
        if brief_breaks(validate_story(story, world, source)):
            raise ValueError(f"Translation structural checks failed: {lang}")
    if config["bonuses"]["back_translation"]:
        back = provider.generate(
            prompt("back_translate", language=lang, source=source.model_dump(), story=story.model_dump()),
            BackTranslation,
            f"back_translate_{lang}",
        )
        write_json(folder / f"back-translation/{lang}.json", back.model_dump())
        if len(back.pages) != len(source.pages) or back.language != lang:
            raise ValueError("Back-translation must preserve all pages and the target locale label")
    return story
