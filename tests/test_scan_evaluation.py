"""Contract evidence with fake predictions, not a real recognition benchmark."""

import json

from PIL import Image

from firefly.config import load_config
from firefly.evaluation import evaluate
from firefly.models import Appearance, Scan


def test_evaluation_uses_runtime_refinement_and_saves_raw_predictions(tmp_path, monkeypatch):
    config = load_config("config/web.json")
    monkeypatch.setenv("FIREFLY_BUDGET_LEDGER", str(tmp_path / "ledger.json"))
    Image.new("RGB", (24, 24), "white").save(tmp_path / "dog.jpg")
    (tmp_path / "manifest.json").write_text(
        json.dumps(
            {
                "images": [
                    {"file": "dog.jpg", "species": "dog", "color": "white", "split": "test"},
                ]
            }
        )
    )
    monkeypatch.setattr(
        "firefly.scan.scan_yolo",
        lambda *a: Scan(
            species="dog", color="orange", confidence=0.9, reason="TEST", ambiguous_color=False, bbox=[]
        ),
    )
    monkeypatch.setattr(
        "firefly.providers.TextProvider.generate",
        lambda *a: Appearance(
            species="dog", dominant_color="white", features=["no visible accessories"], uncertainty=""
        ),
    )
    report = evaluate(tmp_path / "manifest.json", tmp_path / "out", config)
    assert report["reference_refinement"] and report["color_all_known"]["correct"] == 1
    raw = next((tmp_path / "out/predictions").glob("*/scan-raw.json"))
    assert json.loads(raw.read_text())["color"] == "orange"
    assert json.loads(raw.with_name("scan.json").read_text())["color"] == "white"
