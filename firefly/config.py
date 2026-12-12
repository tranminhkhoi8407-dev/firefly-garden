from __future__ import annotations

import copy
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def merge(base: dict, update: dict) -> dict:
    result = copy.deepcopy(base)
    for key, value in update.items():
        result[key] = (
            merge(result[key], value)
            if isinstance(value, dict) and isinstance(result.get(key), dict)
            else copy.deepcopy(value)
        )
    return result


def load_config(path: str | Path | None = None, _seen: set[Path] | None = None) -> dict:
    from dotenv import load_dotenv

    load_dotenv(ROOT / ".env", override=False)
    target = Path(path or ROOT / "config/default.json").resolve()
    seen = set() if _seen is None else _seen
    if target in seen:
        raise ValueError("Configuration extends cycle")
    seen.add(target)
    data = json.loads(target.read_text(encoding="utf-8"))
    parent = data.pop("extends", None)
    config = merge(load_config(target.parent / parent, seen), data) if parent else data
    if config["mode"] not in {"live", "demo"}:
        raise ValueError("mode must be live or demo")
    if not 0 <= config["max_repairs"] <= 5:
        raise ValueError("max_repairs must be between 0 and 5")
    if config["max_cost_usd"] <= 0:
        raise ValueError("max_cost_usd must be positive")
    for key in ["max_character_repairs", "max_scene_repairs", "max_sprite_repairs"]:
        if not 0 <= config.get(key, 1) <= 2:
            raise ValueError(f"{key} must be between 0 and 2")
    if set(config["languages"]) != {"en", "vi", "fr-FR", "es-ES"}:
        raise ValueError("All four story languages are required")
    return config


def world() -> dict:
    return json.loads((ROOT / "config/world.json").read_text(encoding="utf-8"))


def budget_path(config: dict, output: Path) -> Path:
    """Share the live ceiling across CLI batches, web jobs and evaluation."""
    value = os.getenv("FIREFLY_BUDGET_LEDGER", "").strip() or config.get("budget_ledger")
    return (ROOT / value).resolve() if value else output / "budget-ledger.json"


def character(cid: str, data: dict | None = None) -> dict:
    return next(c for c in (data or world())["characters"] if c["id"] == cid)


def paid_api_paused() -> bool:
    return (
        os.getenv("FIREFLY_PAID_API_PAUSED", "").lower() in {"1", "true"}
        or (ROOT / "outputs/paid-api-paused.flag").exists()
    )


def require_paid_api() -> None:
    if paid_api_paused():
        raise RuntimeError(
            "Paid API requests are paused locally. Existing books and cached audio remain available."
        )


def key_for(provider: str) -> str:
    require_paid_api()
    name = (
        "COMPATIBLE_API_KEY"
        if provider == "compatible"
        else "AZURE_SPEECH_KEY"
        if provider == "azure"
        else "OPENAI_API_KEY"
    )
    key = os.getenv(name, "")
    if not key:
        raise RuntimeError(
            f"{name} is not configured. Copy .env.example to .env and set it locally, or use --config config/demo.json for an explicitly labeled fixture run."
        )
    return key
