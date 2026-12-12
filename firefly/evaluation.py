from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

from .config import budget_path, world
from .content import scan_photo
from .providers import TextProvider
from .storage import Budget, EventLog, digest, write_json


def evaluate(manifest: Path, output: Path, config: dict) -> dict:
    if config["mode"] != "live":
        raise ValueError(
            "Demo fixtures are not model predictions. Recognition evaluation requires live mode."
        )
    data = json.loads(manifest.read_text(encoding="utf-8"))
    images = [r for r in data["images"] if r.get("split") == "test"]
    if not images:
        raise ValueError("No held-out test images")
    output.mkdir(parents=True, exist_ok=True)
    budget = Budget(budget_path(config, output), config["max_cost_usd"])
    rows = []
    for row in images:
        path = manifest.parent / row["file"]
        provider = TextProvider(config, EventLog(output / "events.jsonl", path.name), budget)
        try:
            if config.get("scan", {}).get("provider") == "yolo":
                from .scan import scan_yolo

                with provider.log.span("scan_yolo"):
                    result = scan_yolo(path, config)
            else:
                result = scan_photo(path, provider, world(), config["unknown_threshold"])
            raw = result
            evidence = output / "predictions" / digest(path.read_bytes())[:16]
            write_json(evidence / "scan-raw.json", raw.model_dump())
            if config.get("reference_photo"):
                from .scan import inspect_appearance, refine_scan

                observed = inspect_appearance(path, raw, provider)
                write_json(evidence / "appearance.json", observed.model_dump())
                result = refine_scan(raw, observed)
            write_json(evidence / "scan.json", result.model_dump())
            rows.append(
                {
                    "file": row["file"],
                    "expected_species": row["species"],
                    "expected_color": row["color"],
                    "prediction": result.model_dump(),
                    "error": None,
                }
            )
        except Exception as exc:
            rows.append(
                {
                    "file": row["file"],
                    "expected_species": row["species"],
                    "expected_color": row["color"],
                    "prediction": None,
                    "error": type(exc).__name__,
                }
            )
    known = [r for r in rows if r["expected_species"] != "unknown"]
    unknown = [r for r in rows if r["expected_species"] == "unknown"]

    def metric(rows, predicate):
        correct = sum(bool(r["prediction"]) and predicate(r) for r in rows)
        return {"correct": correct, "total": len(rows), "accuracy": correct / len(rows) if rows else None}

    report = {
        "mode": "live",
        "scan_provider": config.get("scan", {}).get("provider", "vision_api"),
        "reference_refinement": bool(config.get("reference_photo")),
        "dataset": str(manifest),
        "species_known": metric(known, lambda r: r["prediction"]["species"] == r["expected_species"]),
        "color_all_known": metric(known, lambda r: r["prediction"]["color"] == r["expected_color"]),
        "unknown_rejection": metric(unknown, lambda r: r["prediction"]["species"] == "unknown"),
        "joint_known": metric(
            known,
            lambda r: (
                r["prediction"]["species"] == r["expected_species"]
                and r["prediction"]["color"] == r["expected_color"]
            ),
        ),
        "api_errors": sum(r["error"] is not None for r in rows),
        "confusion": dict(
            Counter(
                f"{r['expected_species']}→{r['prediction']['species'] if r['prediction'] else 'API_ERROR'}"
                for r in rows
            )
        ),
        "rows": rows,
        "notes": [
            "All held-out images are counted in denominators, including API failures.",
            "Confidence threshold is uncalibrated until separately validated.",
            "Small hand-labeled dataset; these numbers do not establish generalization to the hidden set.",
        ],
    }
    write_json(output / "metrics.json", report)
    return report
