"""Validate the packaged handoff, decoding every recorded clip. No paid request.

Two kinds of books are packaged:

* The brief's sample outputs: the books listed in samples/live/batch-summary.json (one per photo).
  Each must meet every story rule (eight pages, at most 40 English words a page, one main and one
  supporting character, at least two areas, slogans, skills), keep its pages in the three
  translations, and have a decodable clip with word timings for every page in every language.
* Showcase books: the authored demo books in samples/demo (labelled demo, eleven pages, some with
  five friends) and any other live book. They are longer or larger than the brief's format on
  purpose, so only their files, manifests and audio are checked; they are reported as showcase.

Run from the repository root: `python scripts/verify_samples.py` (writes docs/sample-check.json).
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from firefly.config import world  # noqa: E402
from firefly.media import ffmpeg_executable  # noqa: E402
from firefly.models import AudioManifest, Story  # noqa: E402
from firefly.storage import write_json  # noqa: E402
from firefly.validation import validate_story, words  # noqa: E402

LOCALES = {"en", "fr-FR", "es-ES", "vi"}


def demo_world() -> dict:
    """The pipeline world plus the places that only the authored demo books use."""
    data = world()
    extra = json.loads((ROOT / "config/demo-areas.json").read_text(encoding="utf-8"))["areas"]
    return {**data, "areas": data["areas"] + extra}


def check_audio(folder: Path, page_texts: dict, totals: dict) -> int:
    """Every clip exists, decodes, has a sensible duration and word times that point at displayed words."""
    manifest = AudioManifest.model_validate_json((folder / "audio-manifest.json").read_text(encoding="utf-8"))
    expected = {(lang, n) for lang, pages in page_texts.items() for n in range(1, len(pages) + 1)}
    found = {(p.language, p.page) for p in manifest.pages}
    assert expected <= found, f"{folder.name}: pages without audio {sorted(expected - found)[:5]}"
    for page in manifest.pages:
        if (page.language, page.page) not in expected:
            continue
        file = folder / page.file
        assert file.is_file() and file.stat().st_size > 1000, f"{folder.name}: empty clip {page.file}"
        assert page.duration > 0.25 and page.valid, f"{folder.name}: invalid clip {page.file}"
        display = page_texts[page.language][page.page - 1].split()
        for word in page.words:
            assert 0 <= word.start <= word.end <= page.duration + 0.1, f"{folder.name}: timing {page.file}"
            assert word.index < len(display) and word.word == display[word.index], f"{folder.name}: {page.file}"
        subprocess.run(
            [ffmpeg_executable(), "-v", "error", "-i", str(file), "-f", "null", "-"], check=True, capture_output=True
        )
        totals["clips"] += 1
        totals["seconds"] += page.duration
        totals["timed_words"] += len(page.words)
        totals["providers"][manifest.provider] = totals["providers"].get(manifest.provider, 0) + 1
    return len(manifest.pages)


def load_stories(folder: Path, result: dict, strict: bool) -> dict:
    stories = {}
    for lang, path in result["story_files"].items():
        raw = json.loads((folder / path).read_text(encoding="utf-8"))
        stories[lang] = Story.model_validate(raw) if strict else raw
    assert set(stories) == LOCALES, f"{folder.name}: languages {sorted(stories)}"
    return stories


def main():
    data = world()
    totals = {"clips": 0, "seconds": 0.0, "timed_words": 0, "providers": {}}
    summary = json.loads((ROOT / "samples/live/batch-summary.json").read_text(encoding="utf-8"))
    deliverables = [ROOT / "samples/live" / p["id"] for p in summary["photos"]]
    assert len(deliverables) >= 3, "The brief asks for sample outputs of at least three photos"

    brief_books, word_counts = [], []
    for folder in deliverables:
        result = json.loads((folder / "result.json").read_text(encoding="utf-8"))
        assert result["status"] == "complete" and result["mode"] == "live", f"{folder.name}: not a complete live book"
        scan = json.loads((folder / "scan.json").read_text(encoding="utf-8"))
        assert scan["species"] in data["species"] and scan["color"] in data["colors"], f"{folder.name}: scan"
        assert (folder / "character.png").is_file(), f"{folder.name}: character image"
        stories = load_stories(folder, result, strict=True)
        for lang, story in stories.items():
            issues = validate_story(story, data, stories["en"] if lang != "en" else None)
            assert not issues, f"{folder.name} {lang}: {[(i.code, i.page) for i in issues]}"
        counts = [len(words(page.text)) for page in stories["en"].pages]
        word_counts.extend(counts)
        texts = {lang: [p.text for p in story.pages] for lang, story in stories.items()}
        clips = check_audio(folder, texts, totals)
        brief_books.append(
            {
                "book": folder.name,
                "species_color": f"{scan['species']}/{scan['color']}",
                "main": stories["en"].main_id,
                "supporting": stories["en"].supporting_id,
                "areas": sorted({p.area_id for p in stories["en"].pages}),
                "english_words_per_page": [min(counts), max(counts)],
                "audio_clips": clips,
            }
        )

    showcase = []
    others = [f.parent for f in sorted((ROOT / "samples/live").glob("*/result.json")) if f.parent not in deliverables]
    for folder in others + [f.parent for f in sorted((ROOT / "samples/demo").glob("*/result.json"))]:
        result = json.loads((folder / "result.json").read_text(encoding="utf-8"))
        stories = load_stories(folder, result, strict=False)
        texts = {
            lang: [" ".join(s["text"] for s in p["segments"]) for p in story["pages"]]
            for lang, story in stories.items()
        }
        clips = check_audio(folder, texts, totals)
        showcase.append(
            {
                "book": f"{folder.parent.name}/{folder.name}",
                "mode": result.get("mode"),
                "pages": len(stories["en"]["pages"]),
                "audio_clips": clips,
                "note": "showcase: files and audio checked, not the brief's eight-page story rules",
            }
        )

    report = {
        "passed": True,
        "brief_sample_books": brief_books,
        "english_words_per_page": {"min": min(word_counts), "max": max(word_counts)},
        "showcase_books": showcase,
        "audio_files_decoded": totals["clips"],
        "audio_seconds": round(totals["seconds"], 2),
        "timed_words": totals["timed_words"],
        "audio_files_by_provider": totals["providers"],
        "verification_paid_calls": 0,
    }
    write_json(ROOT / "docs/sample-check.json", report)
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
