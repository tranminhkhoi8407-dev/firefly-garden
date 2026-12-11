"""Validate the actual packaged handoff, including decoding every recorded clip."""

from __future__ import annotations

import json
import subprocess

from firefly.config import ROOT, world
from firefly.demo_readiness import LOCALES, prepared_book_ready
from firefly.media import ffmpeg_executable
from firefly.models import AudioManifest, Story
from firefly.storage import digest, write_json
from firefly.validation import validate_story, words
from firefly.voice_cast import cast


def main():
    folders = sorted((ROOT / "samples/demo").glob("*/result.json"))
    assert len(folders) >= 3, "Package at least three completed sample books"
    data = world()
    clips, duration, coverage, word_counts = 0, 0.0, [], []
    under_gate, providers, friends = [], {}, set()
    for result_file in folders:
        folder = result_file.parent
        result = json.loads(result_file.read_text(encoding="utf-8"))
        assert prepared_book_ready(folder, result), f"Incomplete prepared book: {folder}"
        stories = {
            lang: Story.model_validate_json((folder / path).read_text(encoding="utf-8"))
            for lang, path in result["story_files"].items()
        }
        assert set(stories) == LOCALES
        friends.add(stories["en"].main_id)
        for lang, story in stories.items():
            assert not validate_story(story, data, stories["en"] if lang != "en" else None)
        word_counts.extend(len(words(page.text)) for page in stories["en"].pages)
        primary = AudioManifest.model_validate_json(
            (folder / "audio-manifest.json").read_text(encoding="utf-8")
        )
        companion_path = folder / "audio-manifest-character.json"
        manifests = {"toy": primary}
        if companion_path.exists():
            companion = AudioManifest.model_validate_json(companion_path.read_text(encoding="utf-8"))
            proof = json.loads((folder / "character-voice.json").read_text(encoding="utf-8"))
            assert proof["main_id"] == stories["en"].main_id
            assert proof["source_manifest_hash"] == digest(primary.model_dump())
            for page in companion.pages:
                assert digest((folder / page.file).read_bytes()) == proof["files"][page.file]
            if proof["method"] == "native_openai_performance":
                profiles = cast()
                assert proof["profiles_hash"] == digest(profiles)
                main_voice = profiles["profiles"][stories["en"].main_id]["openai_voice"]
                assert all(
                    v.split("#")[0] in {main_voice, "cedar"} for p in companion.pages for v in p.voices
                )
            manifests["companion"] = companion
        if primary.provider == "prepared_storybook_fixture":
            assert (folder / "audio-provenance.json").is_file()
        for variant, manifest in manifests.items():
            assert len(manifest.pages) == 32 and {(p.language, p.page) for p in manifest.pages} == {
                (lang, n) for lang in stories for n in range(1, 9)
            }
            for page in manifest.pages:
                file = folder / page.file
                assert file.is_file() and file.stat().st_size > 1000 and page.duration > 0.25 and page.valid
                assert page.timing_source != "unavailable" and page.words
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
                providers[manifest.provider] = providers.get(manifest.provider, 0) + 1
                if page.alignment_coverage < 0.8:
                    under_gate.append(
                        {
                            "book": folder.name,
                            "variant": variant,
                            "language": page.language,
                            "page": page.page,
                            "coverage": round(page.alignment_coverage, 4),
                        }
                    )
                clips += 1
    report = {
        "passed": True,
        "evidence": "Authored sample books; voice providers reported from the decoded manifests",
        "books": len(folders),
        "friends": sorted(friends),
        "story_json_files": len(folders) * 4,
        "audio_files_decoded": clips,
        "audio_seconds": round(duration, 2),
        "audio_files_by_provider": providers,
        "english_words_per_page": {"min": min(word_counts), "max": max(word_counts)},
        "measured_word_coverage": {
            "min": round(min(coverage), 4),
            "mean": round(sum(coverage) / len(coverage), 4),
        },
        "pages_below_80_percent_alignment": under_gate,
        "alignment_note": "Complete recordings retained; only measured matched words highlighted. ASR is not a human pronunciation assessment.",
        "verification_paid_calls": 0,
    }
    write_json(ROOT / "docs/sample-check.json", report)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
