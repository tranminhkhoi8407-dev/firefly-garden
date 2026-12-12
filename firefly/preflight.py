import importlib.util
import json
import os

from .config import ROOT, paid_api_paused
from .media import ffmpeg_executable


def preflight(config: dict) -> dict:
    errors = []
    if config["mode"] == "live":
        if paid_api_paused():
            errors.append("Paid API requests are paused locally. Read existing books; no credit is required for playback.")
        if config.get("scan", {}).get("provider") == "yolo":
            from pathlib import Path

            if not importlib.util.find_spec("ultralytics") or not importlib.util.find_spec("cv2"):
                errors.append("Install scan dependencies: pip install -r requirements-scan.lock")
            if not Path(config["scan"]["model"]).is_file():
                errors.append(
                    "Download YOLO weights: python -m firefly doctor --config config/web.json --prepare-scan"
                )
        providers = [config["text"]["provider"], config["image"]["provider"], config["voice"]["provider"]]
        if any(p in {"openai", "openai_realtime", "openai_tts", "gateway_tts"} for p in providers) and not os.getenv("OPENAI_API_KEY"):
            errors.append("Set OPENAI_API_KEY in .env")
        if "compatible" in providers and not os.getenv("COMPATIBLE_API_KEY"):
            errors.append("Set COMPATIBLE_API_KEY")
        if "azure" in providers and not all(
            os.getenv(k) for k in ["AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION"]
        ):
            errors.append("Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION")
        if (config["alignment"]["required"] and config["alignment"]["provider"] == "whisper"
                and not importlib.util.find_spec("faster_whisper")):
            errors.append("Install alignment extra: pip install -e .[alignment]")
        if config["voice"]["provider"] == "edge_tts" and not importlib.util.find_spec("edge_tts"):
            errors.append("Install the free voice: pip install -r requirements.lock (edge-tts)")
        if config["alignment"]["provider"] == "tts_events" and config["voice"]["provider"] != "edge_tts":
            errors.append("alignment.provider tts_events needs a voice that reports word boundaries (edge_tts)")
        try:
            ffmpeg_executable()
        except RuntimeError:
            errors.append("Install ffmpeg or imageio-ffmpeg")
    return {"ok": not errors, "mode": config["mode"], "errors": errors, "paid_requests": 0}



def _source(name: str, in_file: str, used: str) -> str:
    if not used:
        return "not set"
    if in_file and used != in_file:
        return "system environment variable (overrides .env)"
    return ".env" if used == in_file else "environment variable"


def key_source(name: str = "OPENAI_API_KEY") -> dict:
    """Where the key and the API base come from. Never reveals the key (only its last 4 characters)."""
    from dotenv import dotenv_values

    from .config import OPENAI_DEFAULT_BASE_URL

    file_values = dotenv_values(ROOT / ".env") if (ROOT / ".env").exists() else {}
    used = os.getenv(name, "").strip()
    in_file = (file_values.get(name) or "").strip()
    info = {"configured": bool(used), "ends_with": used[-4:] if len(used) > 8 else None,
            "source": _source(name, in_file, used)}
    base_used = (os.getenv("OPENAI_BASE_URL") or "").strip()
    base_file = (file_values.get("OPENAI_BASE_URL") or "").strip()
    info["base_url_source"] = _source("OPENAI_BASE_URL", base_file, base_used) if base_used else "default"
    if base_used and base_file and base_used.rstrip("/") == base_file.rstrip("/"):
        info["base_url_source"] = ".env"
    warnings = []
    for var, file_value, value in [(name, in_file, used), ("OPENAI_BASE_URL", base_file, base_used)]:
        if value and file_value and value.rstrip("/") != file_value.rstrip("/"):
            shown, in_env = (f"...{value[-4:]}", f"...{file_value[-4:]}") if var == name else (value, file_value)
            warnings.append(
                f"A Windows/shell environment variable {var} ({shown}) is used instead of the value in .env "
                f"({in_env}). "
                f"Remove it: PowerShell `[Environment]::SetEnvironmentVariable('{var}', $null, 'User')` and "
                f"`Remove-Item Env:{var}`, then open a new terminal."
            )
    if not base_used and used and not used.startswith(("sk-proj-", "sk-svcacct-", "sk-admin-")):
        info["note"] = (f"No OPENAI_BASE_URL: requests go to {OPENAI_DEFAULT_BASE_URL}. A key bought from a "
                        "gateway/reseller needs OPENAI_BASE_URL=<its /v1 URL> in .env.")
    if warnings:
        info["warning"] = " ".join(warnings)
    return info


def configured_models(config: dict) -> dict[str, str]:
    """Model ids this profile will request over the OpenAI protocol (role -> model)."""
    models = {}
    if config["text"]["provider"] == "openai":
        models["text"] = config["text"]["model"]
        if config["text"].get("review_model"):
            models["checks"] = config["text"]["review_model"]
    if config["image"]["provider"] == "openai":
        models["image"] = config["image"]["model"]
    if config["voice"]["provider"] in {"openai_realtime", "openai_tts", "gateway_tts"}:
        models["voice"] = config["voice"]["model"]
    return models


def check_openai_key(config: dict | None = None, timeout: float = 15.0) -> dict:
    """Free authenticated request (GET {base}/models) against the effective base URL.

    Proves the key works for that gateway before any paid step, and lists which configured models the
    key can actually call. Never sends a paid request, never logs the key.
    """
    import httpx

    from .config import OPENAI_DEFAULT_BASE_URL, openai_base_url

    info = key_source()
    try:
        base = openai_base_url()
    except RuntimeError as exc:
        return {**info, "ok": False, "error": str(exc)}
    host = httpx.URL(base).host
    info["base_url"] = base  # Safe to log: a URL, no credentials (validated: no query string).
    key = os.getenv("OPENAI_API_KEY", "").strip()
    if not key:
        return {**info, "ok": False, "error": "OPENAI_API_KEY is not set"}
    try:
        response = httpx.get(f"{base}/models", headers={"Authorization": f"Bearer {key}"}, timeout=timeout)
    except httpx.HTTPError as exc:
        return {**info, "ok": False, "error": f"Network error reaching {host}: {type(exc).__name__}"}
    official = base.rstrip("/") == OPENAI_DEFAULT_BASE_URL
    if response.status_code != 200:
        try:
            detail = str(response.json().get("error", {}).get("message", ""))[:200]
        except (ValueError, AttributeError):
            detail = ""
        detail = detail.replace(key, "[key]")  # Some gateways echo part of the token.
        if response.status_code == 401:
            hint = (
                "Rejected by api.openai.com. If the key comes from a gateway/reseller (e.g. ShopAIKey), set "
                "OPENAI_BASE_URL to its /v1 URL in .env; otherwise create a new key at platform.openai.com."
                if official
                else f"Rejected by {host}: copy the key again from that provider's dashboard (no spaces or "
                "quotes) and check that it is enabled and has credit."
            )
        else:
            hint = {
                403: f"{host} refused this key for the request (check the key's permissions/group).",
                404: f"{host} has no /models endpoint at this base URL; check OPENAI_BASE_URL ends with /v1.",
                429: f"{host}: quota or rate limit; check the credit on that account.",
            }.get(response.status_code, f"Unexpected HTTP {response.status_code} from {host}.")
        return {**info, "ok": False, "status": response.status_code, "error": hint, "detail": detail}
    info.update(ok=True, status=200)
    try:
        available = {m["id"] for m in response.json().get("data", []) if isinstance(m, dict) and "id" in m}
    except (ValueError, AttributeError):
        available = set()
    info["models_listed"] = len(available)
    if available:  # Ids only (no key): lets the profile be matched to what this gateway actually serves.
        target = ROOT / "outputs/api-models.json"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps({"base_url": base, "models": sorted(available)}, indent=2), encoding="utf-8")
        info["models_file"] = "outputs/api-models.json"
    if config and available:
        wanted = configured_models(config)
        missing = {role: model for role, model in wanted.items() if model not in available}
        info["models"] = {role: ("available" if role not in missing else "NOT LISTED") for role in wanted}
        if missing:
            info["missing_models"] = missing
            info["similar_models"] = {
                role: sorted(m for m in available if m.startswith(model.split("-")[0] + "-")
                             and any(part in m for part in model.split("-")[1:3]))[:8]
                for role, model in missing.items()
            }
    return info
