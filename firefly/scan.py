"""Local YOLO species detection and crop-based color; no fixture fallback in live mode."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from .models import Scan


@lru_cache(maxsize=2)
def detector(weights: str):
    from ultralytics import YOLO

    model = YOLO(weights)
    if "world" in weights.lower() and hasattr(model, "set_classes"):
        from scripts.yolo_animal_scan import WORLD_PROMPTS

        model.set_classes(WORLD_PROMPTS)
    return model


def scan_yolo(path: Path, config: dict) -> Scan:
    from scripts.yolo_animal_scan import scan_single_image

    cfg = config["scan"]
    weights = str(Path(cfg["model"]).resolve())
    if not Path(weights).is_file():
        raise RuntimeError(
            "YOLO weights missing. Run python -m firefly doctor --config config/web.json --prepare-scan"
        )
    return Scan.model_validate(scan_single_image(detector(weights), path, cfg.get("confidence", 0.28)))
