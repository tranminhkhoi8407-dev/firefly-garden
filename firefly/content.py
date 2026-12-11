from __future__ import annotations

import re
from pathlib import Path

from .config import character
from .models import BackTranslation, Issue, Outline, Review, Scan, Story
from .providers import TextProvider, prompt
from .storage import write_json
from .validation import validate_story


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
    supports = [c for c in world["characters"] if c["role"] == "supporting"]
    support = supports[int(input_hash[:8], 16) % len(supports)]
    return main, support


def normalize_glossary(story: Story, cast: list[dict], locale: str, source: Story | None = None) -> Story:
    normalized = story.model_copy(deep=True)
    originals = {segment.id: segment for page in source.pages for segment in page.segments} if source else {}
    for member in cast:
        local = member["locales"][locale]
        species = re.escape(local["species_noun"])
        given = re.escape(member["given_name"])
        name = re.compile(rf"(?<!\w)(?:{species}\s+)?{given}(?!\w)", re.IGNORECASE)
        for page in normalized.pages:
            for segment in page.segments:
                segment.text = name.sub(lambda _: local["name"], segment.text)
                original = originals.get(segment.id)
                if (
                    original
                    and original.speaker == segment.speaker == member["id"]
                    and original.text.strip() == member["locales"]["en"]["slogan"]
                ):
                    segment.text = local["slogan"]
    return normalized


def checked_story(
    story: Story,
    world: dict,
    provider: TextProvider,
    folder: Path,
    max_repairs: int,
    source: Story | None = None,
    identity: tuple[str, str, str, str, str] | None = None,
) -> Story:
    folder.mkdir(parents=True, exist_ok=True)
    # A translation may initially contain a wrong identity. Its repair target is
    # the English source, not the erroneous first translation.
    expected = source or story
    identity = identity or (
        story.language,
        expected.main_id,
        expected.supporting_id,
        expected.species,
        expected.color,
    )
    locale, main_id, supporting_id, species, color = identity
    cast = [character(main_id, world), character(supporting_id, world)]
    best_translation = None
    for round_no in range(max_repairs + 1):
        version = f"version-{round_no}.json"
        write_json(folder / version, story.model_dump())
        normalized = normalize_glossary(story, cast, locale, source)
        if normalized != story:
            story = normalized
            version = f"normalized-{round_no}.json"
            write_json(folder / version, story.model_dump())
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
        review = None
        if not deterministic:
            instruction = (
                prompt(
                    "translation_review", world=world, source=source.model_dump(), story=story.model_dump()
                )
                if source
                else prompt(
                    "review",
                    characters=cast,
                    identity={"species": species, "color": color},
                    areas=world["areas"],
                    story=story.model_dump(),
                )
            )
            review = provider.generate(instruction, Review, f"review_{locale}_{round_no}")
        issues = deterministic + (review.issues if review else [])
        # An internally contradictory critic never silently passes.
        passed = not issues and review is not None and review.passed
        evidence = {
            "round": round_no,
            "version": version,
            "passed": passed,
            "deterministic_issues": [i.model_dump() for i in deterministic],
            "semantic_review": review.model_dump() if review else None,
            "kind": "live_review",
        }
        write_json(folder / f"review-{round_no}.json", evidence)
        if passed:
            write_json(
                folder / "result.json",
                {
                    "passed": True,
                    "repairs": round_no,
                    "version": version,
                    "review": f"review-{round_no}.json",
                },
            )
            return story
        if (
            source
            and review
            and review.issues
            and not any("safety" in f"{item.group} {item.code}".lower() for item in review.issues)
            and (best_translation is None or len(review.issues) <= best_translation[0])
        ):
            best_translation = (len(review.issues), story, version, round_no, review.issues)
        if round_no == max_repairs:
            if best_translation is not None:
                _, readable, best_version, best_round, outstanding = best_translation
                write_json(
                    folder / "result.json",
                    {
                        "passed": False,
                        "available_for_review": True,
                        "repairs": round_no,
                        "version": best_version,
                        "review": f"review-{best_round}.json",
                        "issues": [item.model_dump() for item in outstanding],
                    },
                )
                return readable
            write_json(
                folder / "result.json",
                {
                    "passed": False,
                    "repairs": round_no,
                    "issues": [i.model_dump() for i in issues],
                    "review_passed": review.passed if review else None,
                },
            )
            raise ValueError(
                f"{story.language} quality checks failed after {max_repairs} repair rounds; see {folder.name}/result.json"
            )
        serialized = [i.model_dump() for i in issues] or [
            {"code": "critic_rejected", "detail": review.notes if review else "", "page": 0}
        ]
        instruction = prompt("repair", issues=serialized, world=world, story=story.model_dump())
        if source:
            instruction += "\nPreserve the original English meaning. SOURCE:\n" + source.model_dump_json()
        story = provider.generate(instruction, Story, f"repair_{locale}_{round_no + 1}")
    raise AssertionError("unreachable")


def make_story(
    scan: Scan, main: dict, support: dict, world: dict, provider: TextProvider, folder: Path, config: dict
) -> Story:
    common = dict(characters=[main, support], areas=world["areas"], species=scan.species, color=scan.color)
    outline = provider.generate(
        prompt("outline", location=world["location"]["en"], **common), Outline, "outline_api"
    )
    write_json(folder / "outline.json", outline.model_dump())
    identity = {
        "language": "en",
        "main_id": main["id"],
        "supporting_id": support["id"],
        "species": scan.species,
        "color": scan.color,
    }
    story = provider.generate(
        prompt("story", outline=outline.model_dump(), identity=identity, **common), Story, "story_api"
    )
    return checked_story(
        story,
        world,
        provider,
        folder / "quality/en",
        config["max_repairs"],
        identity=("en", main["id"], support["id"], scan.species, scan.color),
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
            story, world, provider, folder / f"quality/{lang}", config["max_repairs"], source
        )
    else:
        issues = validate_story(story, world, source)
        if issues:
            raise ValueError(f"Translation structural checks failed: {lang}")
    return story


def back_translate_story(source: Story, story: Story, provider: TextProvider, destination: Path) -> None:
    instruction = prompt("back_translate", source=source.model_dump(), story=story.model_dump())
    for attempt in range(2):
        back = provider.generate(instruction, BackTranslation, f"back_translate_{story.language}")
        if len(back.pages) == len(source.pages) and all(page.strip() for page in back.pages):
            back.language = story.language
            write_json(destination, back.model_dump())
            return
        if attempt == 0:
            instruction += (
                f"\nReturn exactly {len(source.pages)} nonempty strings, one per source page in order."
            )
    raise ValueError("Back-translation page count mismatch")
