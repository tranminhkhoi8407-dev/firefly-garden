import json
import socket

from firefly.audio import VoiceProvider
from firefly.config import ROOT, world
from firefly.demo import fixture_story
from firefly.neural_demo_audio import voice_blocks
from scripts.prepare_voice_benchmark import build_catalog, sha


def test_fixed_neural_roles_and_companion_are_separate_in_all_languages():
    settings = json.loads((ROOT / "config/demo.json").read_text())["demo_narration"]
    for language in ["en", "vi", "fr-FR", "es-ES"]:
        story = fixture_story("bobo", "brown", language, world())
        fixed = voice_blocks(story, settings, language)
        for block in fixed:
            expected = (
                settings["supporting_voices"][language]
                if block["actor"] == "pip"
                else settings["voices"][language]
            )
            assert block["voice"] == expected
        assert {b["voice"] for b in fixed} == {
            settings["voices"][language],
            settings["supporting_voices"][language],
        }
        companion = voice_blocks(story, settings, language, companion=True)
        assert {b["voice"] for b in companion} == {"ash", "cedar"}
        assert " ".join(b["text"] for b in fixed) == " ".join(b["text"] for b in companion)


def test_benchmark_only_reads_real_saved_audio_and_cannot_synthesize(monkeypatch):
    def forbidden(*args, **kwargs):
        raise AssertionError("R4A preparation must not synthesize or connect to a provider")

    monkeypatch.setattr(VoiceProvider, "synthesize", forbidden)
    monkeypatch.setattr(socket, "create_connection", forbidden)
    catalog, copies = build_catalog()
    assert len(catalog["samples"]) == 10
    assert all(s["metrics"]["duration"] > 0 for s in catalog["samples"])
    assert all(s["metrics"]["peak_dbfs"] <= 0 for s in catalog["samples"])
    assert all(r["human_score"] is None and r["production_approval"] is False for r in catalog["matrix"])
    assert all(r["new_script_status"] == "not_generated" for r in catalog["matrix"])
    assert not any(s["provider"] == "openai_realtime" and s["language"] == "en" for s in catalog["samples"])
    assert not any(s["voice"] == "cedar" for s in catalog["samples"])
    for source, name in copies:
        assert sha(source) == sha(ROOT / "frontend/public/voice-studio" / name)
    for sample in catalog["samples"]:
        assert sample["sha256"] == sha(ROOT / "frontend/public" / sample["file"].lstrip("/"))
    bobo = next(s for s in catalog["samples"] if s["id"] == "saved-bobo")
    assert bobo["transcript_matches_text"] is False  # Retain the real accent discrepancy for human review.


def test_reference_reuse_is_visible_and_does_not_approve_a_new_performance():
    catalog, _ = build_catalog()
    bobo_alt = next(
        r
        for r in catalog["matrix"]
        if r["character"] == "bobo" and r["language"] == "vi" and r["candidate"] == "openai-sage"
    )
    assert bobo_alt["reference_sample_ids"] == ["saved-tilo"]
    assert bobo_alt["new_script_status"] == "not_generated"
    narrator = next(s for s in catalog["samples"] if s["id"] == "saved-narrator")
    assert narrator["model"] == "not recorded in guidance manifest"
