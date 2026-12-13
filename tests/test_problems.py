"""The reason a stopped book shows the family: structured, concrete and free of raw provider text."""

import json

from firefly.problems import describe
from firefly.providers import ProviderError
from firefly.storage import BudgetExceeded


def test_spending_ceiling_names_the_numbers_and_says_retry_will_not_help(tmp_path):
    exc = BudgetExceeded("Application budget would exceed $17.00; estimated committed $16.7595. Resume after ...")
    problem = describe(exc, "animation", tmp_path)
    assert problem == {"step": "animation", "retry_helps": False, "code": "budget", "limit_usd": 17.0, "committed_usd": 16.76}


def test_story_rule_lists_the_page_and_word_count(tmp_path):
    report = tmp_path / "quality" / "en" / "result.json"
    report.parent.mkdir(parents=True)
    report.write_text(json.dumps({"passed": False, "issues": [
        {"code": "word_limit", "page": 5, "detail": "41 words; maximum 40", "group": "requirements"},
        {"code": "slogan", "page": 2, "detail": "missing", "group": "requirements"},
    ]}), encoding="utf-8")
    problem = describe(ValueError("en quality checks failed after 2 repair rounds; see en/result.json"), "story", tmp_path)
    assert problem["code"] == "story_rules" and problem["retry_helps"] and problem["language"] == "en"
    assert problem["issues"] == [{"code": "word_limit", "page": 5, "words": 41, "max": 40}, {"code": "slogan", "page": 2}]


def test_translation_rule_uses_that_language_report(tmp_path):
    (tmp_path / "quality" / "vi").mkdir(parents=True)
    (tmp_path / "quality" / "vi" / "result.json").write_text(json.dumps({"issues": [{"code": "segment_ids", "page": 3, "detail": "x"}]}), encoding="utf-8")
    problem = describe(ValueError("vi quality checks failed after 2 repair rounds"), "translate_vi", tmp_path)
    assert problem["code"] == "story_rules" and problem["language"] == "vi" and problem["issues"][0]["page"] == 3


def test_voice_service_paused_api_and_portrait_check(tmp_path):
    assert describe(ProviderError("tts_api: edge voice failed after 6 attempts (...)"), "audio", tmp_path)["code"] == "voice_service"
    paused = describe(RuntimeError("Paid API requests are paused locally. Existing books ..."), "story", tmp_path)
    assert paused["code"] == "paid_paused" and not paused["retry_helps"]
    (tmp_path / "character-check.json").write_text(json.dumps({"species_matches": True, "color_matches": False}), encoding="utf-8")
    portrait = describe(ValueError("Generated character failed identity check (...)"), "character", tmp_path)
    assert portrait["code"] == "portrait_check" and portrait["failed_checks"] == ["color_matches"]
    assert describe(KeyError("x"), "outline", tmp_path)["code"] == "other"


def test_a_stopped_book_carries_its_problem(tmp_path, monkeypatch):
    from firefly.pipeline import run_photo
    from tests.test_painted import fake_world

    photo, config, _ = fake_world(tmp_path, monkeypatch, painting_fails=False)

    def story(*a):
        raise ValueError("en quality checks failed after 2 repair rounds; see en/result.json")

    monkeypatch.setattr("firefly.pipeline.make_story", story)
    state = run_photo(photo, tmp_path / "out", config, instance_id="9" * 24)
    assert state["status"] == "failed" and state["problem"]["code"] == "story_rules"
    assert state["problem"]["step"] == "story"
