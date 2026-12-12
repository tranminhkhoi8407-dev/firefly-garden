import importlib.util
import os

from .config import paid_api_paused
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
