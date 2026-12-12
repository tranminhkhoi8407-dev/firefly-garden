#!/usr/bin/env python3
"""Part A Computer Vision Animal Scan using Ultralytics YOLO + HSV Color Analysis.

Supports:
  1. Open-vocabulary YOLO-World (`yolov8s-worldv2.pt` / `yoloe`) recognizing all 5
     target species (rabbit, cat, dog, duck, turtle) plus distractor classes for
     unknown rejection without retraining.
  2. Open Images V7 pretrained YOLOv8 (`yolov8s-oiv7.pt`) which natively includes
     Rabbit, Cat, Dog, Duck, Turtle, and Tortoise among its 600 classes.
  3. Custom fine-tuned YOLOv8 / YOLO26 weights (`--model best.pt`).

Usage:
  pip install ultralytics opencv-python numpy
  python scripts/yolo_animal_scan.py --manifest data/photos/manifest.json --out outputs/yolo_scan_metrics.json
  python scripts/yolo_animal_scan.py --image data/photos/dog-brown.jpg --model yolov8s-worldv2.pt
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

# cv2/numpy are imported where needed so the detection rules can be unit-tested without them.

ALLOWED_SPECIES = {"rabbit", "cat", "dog", "duck", "turtle"}
ALLOWED_COLORS = ["white", "black", "brown", "orange", "yellow"]

WORLD_PROMPTS = [
    "rabbit",
    "cat",
    "dog",
    "duck",
    "turtle",
    "tortoise",
    "horse",
    "bird",
    "cow",
    "sheep",
    "person",
]

LABEL_NORMALIZATION = {
    "rabbit": "rabbit",
    "bunny": "rabbit",
    "hare": "rabbit",
    "cat": "cat",
    "kitten": "cat",
    "dog": "dog",
    "puppy": "dog",
    "duck": "duck",
    "duckling": "duck",
    "turtle": "turtle",
    "tortoise": "turtle",
    "sea turtle": "turtle",
}

# Open Images V7 also predicts parent classes. They overlap the real subject and must not win.
GENERIC_PARENT_LABELS = {
    "animal", "mammal", "carnivore", "reptile", "vertebrate", "invertebrate", "marine mammal", "pet",
}
# A generic "bird" box is only a duck candidate; the vision review must confirm it.
DUCK_CANDIDATE_LABELS = {"bird"}
NON_ANIMAL_LABELS = {"person", "man", "woman", "boy", "girl", "human face", "human head", "human hand"}


def choose_detection(detections: list[dict]) -> tuple[dict | None, str | None]:
    """Pick the subject from YOLO detections: [{label, conf, area_ratio, box}].

    Returns (detection, species) where species is a supported label, or None for unknown.
    Supported species compete first; an unsupported animal that clearly dominates them still
    yields unknown, so a horse with a faint false "dog" box is not forced into the list.
    """

    def dominance(d):
        return d["conf"] * (0.65 + 0.35 * min(1.0, d["area_ratio"] * 2.5))

    usable = [d for d in detections if d["label"] not in GENERIC_PARENT_LABELS]
    targets = [d for d in usable if d["label"] in LABEL_NORMALIZATION]
    others = [
        d for d in usable
        if d["label"] not in LABEL_NORMALIZATION
        and d["label"] not in DUCK_CANDIDATE_LABELS
        and d["label"] not in NON_ANIMAL_LABELS
    ]
    best_other = max(others, key=dominance, default=None)
    if targets:
        best = max(targets, key=dominance)
        if best_other and dominance(best_other) > 1.5 * dominance(best):
            return best_other, None
        return best, LABEL_NORMALIZATION[best["label"]]
    birds = [d for d in usable if d["label"] in DUCK_CANDIDATE_LABELS]
    if birds and not (best_other and dominance(best_other) > dominance(max(birds, key=dominance))):
        return max(birds, key=dominance), "duck"
    if best_other:
        return best_other, None
    return max(usable, key=dominance, default=None), None


def classify_dominant_color(bgr_crop) -> tuple[str, bool]:
    """Classify dominant coat/plumage/shell color into the 5 allowed palette labels."""
    import cv2

    if bgr_crop.size == 0:
        return "brown", True

    h, w = bgr_crop.shape[:2]
    # Center-weighted foreground region (reduces background/corner leakage inside bbox)
    y0, y1 = int(h * 0.12), max(int(h * 0.88), 1)
    x0, x1 = int(w * 0.12), max(int(w * 0.88), 1)
    roi = bgr_crop[y0:y1, x0:x1]
    if roi.size == 0:
        roi = bgr_crop

    hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV).reshape(-1, 3)
    scores: dict[str, int] = {c: 0 for c in ALLOWED_COLORS}

    for hue, sat, val in hsv:
        if val < 55:
            scores["black"] += 1
        elif sat < 42 and val >= 165:
            scores["white"] += 1
        elif 20 <= hue <= 36 and sat >= 75 and val >= 115:
            scores["yellow"] += 1
        elif 7 <= hue < 20 and sat >= 95 and val >= 110:
            scores["orange"] += 1
        elif (hue < 25 or hue >= 165) and val < 175:
            scores["brown"] += 1
        elif sat < 65 and 55 <= val < 165:
            scores["brown"] += 1

    ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)
    top_color, top_count = ranked[0]
    second_count = ranked[1][1]
    total = max(1, sum(scores.values()))
    ambiguous = (second_count / total) > 0.24 and (second_count >= top_count * 0.65)
    return top_color, ambiguous


def scan_single_image(
    model: Any,
    image_path: Path,
    conf_threshold: float = 0.28,
) -> dict[str, Any]:
    import cv2

    img = cv2.imread(str(image_path))
    if img is None:
        raise FileNotFoundError(f"Cannot read image: {image_path}")
    img_h, img_w = img.shape[:2]

    results = model.predict(source=img, conf=conf_threshold, verbose=False)
    boxes = results[0].boxes if results and len(results) else None
    names = results[0].names if results and len(results) else model.names

    if boxes is None or len(boxes) == 0:
        return {
            "species": "unknown",
            "color": None,
            "confidence": 0.0,
            "ambiguous_color": False,
            "bbox": [],
            "reason": "No target animal detected above confidence threshold.",
        }

    detections = []
    for b in boxes:
        cls_id = int(b.cls[0].item())
        x1, y1, x2, y2 = [float(v) for v in b.xyxy[0].tolist()]
        detections.append(
            {
                "label": str(names.get(cls_id, "unknown")).lower().strip(),
                "conf": float(b.conf[0].item()),
                "area_ratio": max(0.01, ((x2 - x1) * (y2 - y1)) / max(1, img_w * img_h)),
                "box": (x1, y1, x2, y2),
            }
        )
    chosen, norm_species = choose_detection(detections)
    if chosen is None or norm_species is None:
        label = chosen["label"] if chosen else "nothing usable"
        return {
            "species": "unknown",
            "color": None,
            "confidence": round(chosen["conf"], 4) if chosen else 0.0,
            "ambiguous_color": False,
            "bbox": [],
            "reason": f"Detected '{label}', which is outside the 5 supported garden species.",
        }
    raw_label, conf, (x1, y1, x2, y2) = chosen["label"], chosen["conf"], chosen["box"]

    ix1, iy1 = max(0, int(x1)), max(0, int(y1))
    ix2, iy2 = min(img_w, int(x2)), min(img_h, int(y2))
    crop = img[iy1:iy2, ix1:ix2]
    color, ambiguous = classify_dominant_color(crop)

    norm_bbox = [
        round(max(0.0, min(1.0, x1 / img_w)), 4),
        round(max(0.0, min(1.0, y1 / img_h)), 4),
        round(max(0.0, min(1.0, x2 / img_w)), 4),
        round(max(0.0, min(1.0, y2 / img_h)), 4),
    ]

    return {
        "species": norm_species,
        "color": color,
        "confidence": round(conf, 4),
        "ambiguous_color": ambiguous,
        "bbox": norm_bbox,
        "reason": f"YOLO detected '{raw_label}' (conf={conf:.2f}) with dominant {color} coat/shell"
        + ("; generic bird box, duck needs vision confirmation." if raw_label in DUCK_CANDIDATE_LABELS else "."),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Part A Animal Scan with Ultralytics YOLO")
    parser.add_argument("--model", default="yolov8s-worldv2.pt", help="YOLO weights (yolov8s-worldv2.pt, yolov8s-oiv7.pt, or custom .pt)")
    parser.add_argument("--image", help="Scan a single image file")
    parser.add_argument("--manifest", help="Evaluate against data/photos/manifest.json")
    parser.add_argument("--conf", type=float, default=0.28, help="Confidence threshold")
    parser.add_argument("--out", help="Optional output JSON path")
    args = parser.parse_args()

    from ultralytics import YOLO  # type: ignore

    model = YOLO(args.model)
    if "world" in args.model.lower() and hasattr(model, "set_classes"):
        model.set_classes(WORLD_PROMPTS)

    if args.image:
        output = scan_single_image(model, Path(args.image), conf_threshold=args.conf)
        print(json.dumps(output, indent=2))
        if args.out:
            Path(args.out).write_text(json.dumps(output, indent=2), encoding="utf-8")
        return

    if args.manifest:
        manifest_path = Path(args.manifest)
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
        rows = []
        species_ok = color_ok = unknown_ok = known_total = unknown_total = 0
        for item in data.get("images", []):
            img_path = manifest_path.parent / item["file"]
            pred = scan_single_image(model, img_path, conf_threshold=args.conf)
            exp_sp = item["species"]
            exp_col = item.get("color")
            if exp_sp == "unknown":
                unknown_total += 1
                if pred["species"] == "unknown":
                    unknown_ok += 1
            else:
                known_total += 1
                if pred["species"] == exp_sp:
                    species_ok += 1
                if pred["color"] == exp_col:
                    color_ok += 1
            rows.append({
                "file": item["file"],
                "expected_species": exp_sp,
                "expected_color": exp_col,
                "prediction": pred,
            })

        report = {
            "model": args.model,
            "species_known_accuracy": round(species_ok / max(1, known_total), 4),
            "color_known_accuracy": round(color_ok / max(1, known_total), 4),
            "unknown_rejection_accuracy": round(unknown_ok / max(1, unknown_total), 4),
            "rows": rows,
        }
        print(json.dumps(report, indent=2))
        if args.out:
            Path(args.out).write_text(json.dumps(report, indent=2), encoding="utf-8")
        return

    parser.print_help()


if __name__ == "__main__":
    main()
