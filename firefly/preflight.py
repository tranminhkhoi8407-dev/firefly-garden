import importlib.util
import os

from .media import ffmpeg_executable


def preflight(config: dict) -> dict:
    errors = []
    if config["mode"] == "live":
        providers = [config["text"]["provider"], config["image"]["provider"], config["voice"]["provider"]]
        if any(p in {"openai", "openai_realtime"} for p in providers) and not os.getenv("OPENAI_API_KEY"):
            errors.append("Set OPENAI_API_KEY in .env")
        if "compatible" in providers and not os.getenv("COMPATIBLE_API_KEY"):
            errors.append("Set COMPATIBLE_API_KEY")
        if "azure" in providers and not all(
            os.getenv(k) for k in ["AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION"]
        ):
            errors.append("Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION")
        if config["alignment"]["required"] and not importlib.util.find_spec("faster_whisper"):
            errors.append("Install alignment extra: pip install -e .[alignment]")
        try:
            ffmpeg_executable()
        except RuntimeError:
            errors.append("Install ffmpeg or imageio-ffmpeg")
    return {"ok": not errors, "mode": config["mode"], "errors": errors, "paid_requests": 0}
