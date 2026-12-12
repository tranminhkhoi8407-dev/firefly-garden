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
    if _seen is None:
        config = apply_model_overlay(config)
        ceiling = (os.getenv("FIREFLY_MAX_COST_USD") or "").strip()
        if ceiling:
            # The spending ceiling is the user's budget, not a property of a profile: .env sets it.
            try:
                config["max_cost_usd"] = float(ceiling)
            except ValueError:
                raise ValueError("FIREFLY_MAX_COST_USD must be a number of US dollars") from None
            if config["max_cost_usd"] <= 0:
                raise ValueError("FIREFLY_MAX_COST_USD must be positive")
    return config


def apply_model_overlay(config: dict) -> dict:
    """FIREFLY_MODELS=config/models/<gateway>.json: model ids and prices of the gateway the key belongs to.

    Applied last, on top of whichever profile was chosen (CLI, web journeys, evaluation), because model
    names and prices depend on the provider behind OPENAI_BASE_URL, not on the profile.
    """
    name = (os.getenv("FIREFLY_MODELS") or "").strip()
    if not name:
        return config
    path = (ROOT / name).resolve() if not Path(name).is_absolute() else Path(name)
    if not path.is_file():
        raise ValueError(f"FIREFLY_MODELS points to a missing file: {name}")
    overlay = {k: v for k, v in json.loads(path.read_text(encoding="utf-8")).items() if not k.startswith("_")}
    merged = merge(config, overlay)
    merged["model_overlay"] = path.relative_to(ROOT).as_posix() if path.is_relative_to(ROOT) else str(path)
    return merged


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


OPENAI_DEFAULT_BASE_URL = "https://api.openai.com/v1"


def openai_base_url() -> str:
    """Effective OpenAI-compatible base URL (OPENAI_BASE_URL, e.g. a reseller gateway; default: OpenAI).

    Every OpenAI-protocol client (Responses, Images, Realtime, doctor) derives its endpoint from this one
    value, so a key issued by a gateway is never sent to api.openai.com.
    """
    from urllib.parse import urlsplit

    value = (os.getenv("OPENAI_BASE_URL") or "").strip().strip('"').strip("'").rstrip("/")
    if not value:
        return OPENAI_DEFAULT_BASE_URL
    parts = urlsplit(value)
    if parts.scheme not in {"https", "http"} or not parts.netloc or parts.query or parts.fragment:
        raise RuntimeError(
            "OPENAI_BASE_URL must look like https://host/v1 (no query string); "
            f"got scheme={parts.scheme or '-'} host={parts.netloc or '-'}"
        )
    return value


def openai_realtime_url(model: str) -> str:
    """WebSocket form of the same base: https://host/v1 -> wss://host/v1/realtime?model=..."""
    from urllib.parse import quote

    base = openai_base_url()
    scheme, rest = base.split("://", 1)
    return f"{'wss' if scheme == 'https' else 'ws'}://{rest}/realtime?model={quote(model, safe='')}"


def key_for(provider: str) -> str:
    require_paid_api()
    name = (
        "COMPATIBLE_API_KEY"
        if provider == "compatible"
        else "AZURE_SPEECH_KEY"
        if provider == "azure"
        else "OPENAI_API_KEY"
    )
    key = os.getenv(name, "").strip()
    if not key:
        raise RuntimeError(
            f"{name} is not configured. Copy .env.example to .env and set it locally, or use --config config/demo.json for an explicitly labeled fixture run."
        )
    return key
