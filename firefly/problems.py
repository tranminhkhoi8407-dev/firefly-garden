"""Why a book stopped, in a form the waiting screen can explain (in the reader's language).

`describe` turns the exception that stopped a book into a small structured record: a stable `code`,
the step, whether pressing "try again" can help, and the concrete facts behind it (which page broke
the 40-word rule and by how much, which spending ceiling was reached, ...). The frontend words it
for the family; nothing here contains a key, a request body or a raw provider response.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from .providers import ProviderError
from .storage import BudgetExceeded

# Steps that write a story or translation quality report in quality/<language>/result.json.
_STORY_STEPS = re.compile(r"^(story|translate_(?P<lang>[a-zA-Z-]+))$")


def _read(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def _story_issues(folder: Path, language: str) -> list[dict]:
    report = _read(folder / "quality" / language / "result.json") or {}
    found = []
    for item in report.get("issues") or []:
        entry = {"code": item.get("code") or "other", "page": item.get("page") or 0}
        words = re.match(r"(\d+) words; maximum (\d+)", item.get("detail") or "")
        if entry["code"] == "word_limit" and words:
            entry["words"], entry["max"] = int(words.group(1)), int(words.group(2))
        found.append(entry)
    return found[:6]


def describe(exc: Exception, step: str, folder: Path) -> dict:
    message = str(exc)
    base = {"step": step, "retry_helps": True}
    if isinstance(exc, BudgetExceeded):
        numbers = re.findall(r"\$(\d+(?:\.\d+)?)", message)
        return {
            **base,
            "code": "budget",
            "retry_helps": False,
            "limit_usd": float(numbers[0]) if numbers else None,
            "committed_usd": round(float(numbers[1]), 2) if len(numbers) > 1 else None,
        }
    if "Paid API requests are paused" in message:
        return {**base, "code": "paid_paused", "retry_helps": False}
    story = _STORY_STEPS.match(step)
    if story and "quality checks failed" in message:
        language = story.group("lang") or "en"
        return {**base, "code": "story_rules", "language": language, "issues": _story_issues(folder, language)}
    if step == "character" and "identity check" in message:
        check = _read(folder / "character-check.json") or {}
        failed = [
            name
            for name in ("species_matches", "color_matches", "consistent_features", "accessories_match", "style_matches")
            if check.get(name) is False
        ]
        return {**base, "code": "portrait_check", "failed_checks": failed}
    if step in {"scan", "appearance"} and "outside" in message and "species" in message.lower():
        return {**base, "code": "unsupported_animal", "retry_helps": False}
    if isinstance(exc, ProviderError) and ("edge voice" in message or "TTS" in message or "tts" in message):
        return {**base, "code": "voice_service"}
    if isinstance(exc, ProviderError) or type(exc).__name__ in {"APIConnectionError", "APITimeoutError", "RateLimitError"}:
        return {**base, "code": "ai_busy"}
    if step.startswith("translate_") or step.startswith("back_translate"):
        return {**base, "code": "translation", "language": step.split("_", 1)[-1]}
    return {**base, "code": "other"}
