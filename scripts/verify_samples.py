"""Validate the actual packaged handoff, including decoding every recorded clip."""

from __future__ import annotations

import json
import subprocess

from firefly.config import ROOT, world
from firefly.media import ffmpeg_executable
from firefly.models import AudioManifest, Story
from firefly.storage import write_json
from firefly.validation import validate_story, words


def main():
    folders = sorted((ROOT / "samples/demo").glob("*/result.json"))
    assert len(folders) >= 3, "At least three completed books required"
    data = world()
    clips, duration, coverage, word_counts = 0, 0.0, [], []
    for result_file in folders:
        folder = result_file.parent
        result = json.loads(result_file.read_text(encoding="utf-8"))
        assert result["mode"] == "demo" and result["status"] == "complete"
        stories = {
            lang: Story.model_validate_json((folder / path).read_text(encoding="utf-8"))
            for lang, path in result["story_files"].items()
        }
        assert set(stories) == {"en", "vi", "fr-FR", "es-ES"}
        for lang, story in stories.items():
            assert not validate_story(story, data, stories["en"] if lang != "en" else None)
        word_counts.extend(len(words(page.text)) for page in stories["en"].pages)
        manifest = AudioManifest.model_validate_json(
            (folder / "audio-manifest.json").read_text(encoding="utf-8")
        )
        assert manifest.provider == "espeak_fixture"
        assert {(p.language, p.page) for p in manifest.pages} == {
            (lang, n) for lang in stories for n in range(1, 9)
        }
        for page in manifest.pages:
            file = folder / page.file
            assert file.is_file() and file.stat().st_size > 1000 and page.duration > 0.25 and page.valid
            assert page.timing_source == "espeak_measured_word_events" and page.words
            display = stories[page.language].pages[page.page - 1].text.split()
            for word in page.words:
                assert 0 <= word.start <= word.end <= page.duration + 0.1
                assert word.index < len(display) and word.word == display[word.index]
            subprocess.run(
                [ffmpeg_executable(), "-v", "error", "-i", str(file), "-f", "null", "-"],
                check=True,
                capture_output=True,
            )
            duration += page.duration
            coverage.append(page.alignment_coverage)
            clips += 1
    report = {
        "passed": True,
        "evidence": "Authored fixture verification; not model accuracy or live TTS quality",
        "books": len(folders),
        "story_json_files": len(folders) * 4,
        "audio_files_decoded": clips,
        "audio_seconds": round(duration, 2),
        "english_words_per_page": {"min": min(word_counts), "max": max(word_counts)},
        "measured_word_coverage": {
            "min": round(min(coverage), 4),
            "mean": round(sum(coverage) / len(coverage), 4),
        },
        "paid_api_calls": 0,
    }
    write_json(ROOT / "docs/sample-check.json", report)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
