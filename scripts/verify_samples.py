"""Validate the actual packaged handoff, including decoding every recorded clip."""

from __future__ import annotations

import json
import subprocess

from firefly.config import ROOT, world
from firefly.media import ffmpeg_executable
from firefly.models import AudioManifest, Story
from firefly.storage import digest, write_json
from firefly.validation import validate_story, words
from firefly.voice_cast import cast


def main():
    folders = sorted((ROOT / "samples/demo").glob("*/result.json"))
    assert len(folders) == 5, "All five friends need a completed book"
    data = world()
    clips, duration, coverage, word_counts = 0, 0.0, [], []
    under_gate, friends = [], set()
    for result_file in folders:
        folder = result_file.parent
        result = json.loads(result_file.read_text(encoding="utf-8"))
        assert result["mode"] == "demo" and result["status"] == "complete"
        stories = {
            lang: Story.model_validate_json((folder / path).read_text(encoding="utf-8"))
            for lang, path in result["story_files"].items()
        }
        assert set(stories) == {"en", "vi", "fr-FR", "es-ES"}
        friends.add(stories["en"].main_id)
        for lang, story in stories.items():
            assert not validate_story(story, data, stories["en"] if lang != "en" else None)
        word_counts.extend(len(words(page.text)) for page in stories["en"].pages)
        provenance = json.loads((folder / "audio-provenance.json").read_text(encoding="utf-8"))
        proof = json.loads((folder / "character-voice.json").read_text(encoding="utf-8"))
        assert proof["method"] == "native_openai_performance"
        assert proof["profiles_hash"] == digest(cast())
        assert proof["main_id"] == stories["en"].main_id
        for name, checksum in {**provenance["files"], **provenance["json_files"]}.items():
            path = (folder / name).resolve()
            assert path.is_relative_to(folder.resolve())
            value = (
                json.loads(path.read_text(encoding="utf-8")) if path.suffix == ".json" else path.read_bytes()
            )
            assert digest(value) == checksum, f"Corrupt packaged artifact: {path}"
        for variant in ("", "-character"):
            manifest = AudioManifest.model_validate_json(
                (folder / f"audio-manifest{variant}.json").read_text(encoding="utf-8")
            )
            assert manifest.provider == "prepared_storybook_fixture"
            if not variant:
                assert (
                    digest(manifest.model_dump())
                    == provenance["manifest_sha256"]
                    == proof["source_manifest_hash"]
                )
            assert {(p.language, p.page) for p in manifest.pages} == {
                (lang, n) for lang in stories for n in range(1, 9)
            }
            for page in manifest.pages:
                file = folder / page.file
                assert file.is_file() and file.stat().st_size > 1000 and page.duration > 0.25 and page.valid
                assert page.timing_source == "measured_speech_boundaries" and page.words
                if variant:
                    main_voice = cast()["profiles"][stories["en"].main_id]["openai_voice"]
                    assert all(v.split("#")[0] in {main_voice, "cedar"} for v in page.voices)
                    assert digest(file.read_bytes()) == proof["files"][page.file]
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
                if page.alignment_coverage < 0.8:
                    under_gate.append(
                        {
                            "book": folder.name,
                            "variant": variant or "narrator",
                            "language": page.language,
                            "page": page.page,
                            "coverage": round(page.alignment_coverage, 4),
                        }
                    )
                clips += 1
    assert friends == set(cast()["profiles"])
    report = {
        "passed": True,
        "evidence": "Authored stories with actual paid OpenAI narration; not evidence of live image recognition/story generation",
        "books": len(folders),
        "story_json_files": len(folders) * 4,
        "audio_files_decoded": clips,
        "audio_seconds": round(duration, 2),
        "english_words_per_page": {"min": min(word_counts), "max": max(word_counts)},
        "measured_word_coverage": {
            "min": round(min(coverage), 4),
            "mean": round(sum(coverage) / len(coverage), 4),
        },
        "pages_below_80_percent_alignment": under_gate,
        "alignment_note": "Complete recordings retained; only measured matched words highlighted. ASR is not a human pronunciation assessment.",
        "verification_paid_calls": 0,
        "narration_preparation": "Paid OpenAI Realtime; cached recordings. Playback and this verification make no API calls.",
    }
    write_json(ROOT / "docs/sample-check.json", report)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
