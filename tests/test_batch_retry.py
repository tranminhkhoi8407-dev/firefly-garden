"""One command tries a failed photo again. Fake providers only: zero paid calls, no model-quality claim."""

import json

from PIL import Image
from test_robustness import fake_providers, lite

from firefly.models import Page, Story
from firefly.pipeline import run_batch
from firefly.providers import ProviderError


def photos(tmp_path, count):
    files = []
    for index in range(count):
        files.append(tmp_path / f"photo-{index + 1}.png")
        Image.new("RGB", (24, 24), (250 - index, 250, 250)).save(files[-1])
    return files


def overlong_first_story(monkeypatch):
    """The first English draft keeps 46 words on page 3 whatever the repairs do, as on 2026-12-13."""
    from firefly.providers import TextProvider

    normal, state = TextProvider.generate, {"drafts": 0, "page": None}

    def generate(self, instruction, model_type, step, images=None):
        if model_type is Page:
            return state["page"]
        story = normal(self, instruction, model_type, step, images)
        if model_type is Story and step == "story_api":
            state["drafts"] += 1
            if state["drafts"] == 1:
                page = story.pages[2]
                page.segments[0].text = " ".join(["soft"] * (46 - len(page.text.split()) + len(page.segments[0].text.split())))
                state["page"] = page.model_copy(deep=True)
        return story

    monkeypatch.setattr("firefly.providers.TextProvider.generate", generate)
    return state


def test_the_two_failures_of_the_logged_run_finish_in_the_same_command(tmp_path, monkeypatch):
    calls = fake_providers(monkeypatch)
    drafts = overlong_first_story(monkeypatch)
    config, _ = lite(tmp_path, monkeypatch)
    rests, lines = [], []
    monkeypatch.setattr("firefly.pipeline.time.sleep", rests.append)
    from firefly.audio import VoiceProvider

    normal, refused = VoiceProvider.synthesize, []

    def speech(self, text, language, voice, destination):
        if self.log.photo == "photo-2.png" and language == "vi" and not rests:
            refused.append(text)
            raise ProviderError("tts_api: edge voice failed after 6 attempts (ConnectionClosedBeforeAudio)")
        return normal(self, text, language, voice, destination)

    monkeypatch.setattr("firefly.audio.VoiceProvider.synthesize", speech)
    summary = run_batch(photos(tmp_path, 3), tmp_path / "out", config, announce=lines.append)
    assert (summary["completed"], summary["failed"]) == (3, 0), summary
    first, second, third = summary["photos"]
    assert first["tries"] == second["tries"] == 2 and "tries" not in third
    # The record stays honest: what stopped each photo the first time is kept.
    assert [f["step"] for f in first["earlier_failures"]] == ["story"]
    assert [f["step"] for f in second["earlier_failures"]] == ["audio"]
    assert refused and rests == [config["batch_retry_wait_seconds"]]
    assert len(lines) == 1 and "photo-1.png, photo-2.png" in lines[0]
    saved = json.loads((tmp_path / "out/batch-summary.json").read_text(encoding="utf-8"))
    assert saved["photos"][1]["earlier_failures"][0]["error_type"] == "ProviderError"
    # Only failed steps ran again: one more story for photo 1, and no second scan or portrait for anyone.
    assert drafts["drafts"] == 4
    assert calls["text"].count("scan_api") == 3 and calls["text"].count("character_identity") == 3


def test_a_photo_that_keeps_failing_stops_after_the_configured_tries(tmp_path, monkeypatch):
    fake_providers(monkeypatch)
    config, _ = lite(tmp_path, monkeypatch)
    monkeypatch.setattr("firefly.pipeline.time.sleep", lambda seconds: None)

    def refuse(self, text, language, voice, destination):
        raise ProviderError("tts_api: edge voice failed after 6 attempts")

    monkeypatch.setattr("firefly.audio.VoiceProvider.synthesize", refuse)
    summary = run_batch(photos(tmp_path, 1), tmp_path / "out", config)
    photo = summary["photos"][0]
    assert summary["failed"] == 1 and photo["step"] == "audio"
    assert photo["tries"] == config["batch_retries"] + 1 and len(photo["earlier_failures"]) == config["batch_retries"]


def test_no_second_try_when_it_cannot_help(tmp_path, monkeypatch):
    calls = fake_providers(monkeypatch)
    config, _ = lite(tmp_path, monkeypatch)
    monkeypatch.setattr("firefly.pipeline.time.sleep", lambda seconds: (_ for _ in ()).throw(AssertionError("waited")))
    broken = tmp_path / "broken.png"
    broken.write_bytes(b"not an image")
    summary = run_batch([broken], tmp_path / "out", config)
    assert summary["failed"] == 1 and "tries" not in summary["photos"][0] and calls["text"] == []

    def rejected(self, text, language, voice, destination):
        raise ProviderError("tts_api: HTTP 401. Check model access/configuration and provider dashboard.")

    monkeypatch.setattr("firefly.audio.VoiceProvider.synthesize", rejected)
    summary = run_batch(photos(tmp_path, 1), tmp_path / "out", config)
    assert summary["failed"] == 1 and "tries" not in summary["photos"][0]
