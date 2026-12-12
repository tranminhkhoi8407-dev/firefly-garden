import json

import pytest
from PIL import Image

from firefly.config import ROOT, load_config
from firefly.pipeline import run_batch
from firefly.storage import digest


@pytest.fixture
def fixture_inputs(tmp_path, monkeypatch):
    # Isolated synthetic test images are unit fixtures, not recognition evidence.
    paths = []
    for i, color in enumerate(["white", "brown", "orange", "gray"]):
        p = tmp_path / f"input-{i}.png"
        Image.new("RGB", (12, 12), color).save(p)
        paths.append(p)
    labels = {
        digest(p.read_bytes()): ("rabbit", "white")
        if i == 0
        else ("dog", "brown")
        if i == 1
        else ("cat", "orange")
        if i == 2
        else ("unknown", None)
        for i, p in enumerate(paths)
    }
    from firefly.models import Scan

    def scan(path, data):
        species, color = labels[digest(path.read_bytes())]
        return Scan(
            species=species,
            color=color,
            confidence=1,
            reason="UNIT FIXTURE ONLY",
            ambiguous_color=False,
            bbox=[],
        )

    monkeypatch.setattr("firefly.pipeline.fixture_scan", scan)
    # Keep pipeline contract tests fast and independent of optional speech packages.
    from firefly.models import AudioManifest

    monkeypatch.setattr(
        "firefly.demo_audio.build_demo_audio",
        lambda *a: AudioManifest(mode="demo", provider="test_fixture", pages=[]),
    )
    return paths


def test_batch_isolates_bad_photo_and_unknown(tmp_path, fixture_inputs):
    corrupt = tmp_path / "corrupt.jpg"
    corrupt.write_text("not an image")
    summary = run_batch(
        [fixture_inputs[0], corrupt, *fixture_inputs[1:]],
        tmp_path / "outputs",
        load_config(ROOT / "config/demo.json"),
    )
    assert summary["completed"] == 3 and summary["failed"] == 1 and summary["unknown"] == 1
    assert len(list((tmp_path / "outputs").glob("*/viewer.html"))) == 3
    for path in (tmp_path / "outputs").glob("*/result.json"):
        assert json.loads(path.read_text(encoding="utf-8"))["mode"] == "demo"


def test_resume_reuses_completed_steps_and_detects_corruption(tmp_path, fixture_inputs):
    out = tmp_path / "outputs"
    config = load_config(ROOT / "config/demo.json")
    first = run_batch(fixture_inputs[:1], out, config, stop_after="story")
    assert first["interrupted"] == 1
    folder = next(p for p in out.iterdir() if p.is_dir())
    before = (folder / "character.png").stat().st_mtime_ns
    second = run_batch(fixture_inputs[:1], out, config)
    assert second["completed"] == 1
    assert (folder / "character.png").stat().st_mtime_ns == before
    assert "resume_hit" in (folder / "events.jsonl").read_text(encoding="utf-8")
    # Altering a generated artifact invalidates its checkpoint.
    (folder / "stories/en.json").write_text("{}")
    third = run_batch(fixture_inputs[:1], out, config)
    assert third["completed"] == 1
    assert len(json.loads((folder / "stories/en.json").read_text(encoding="utf-8"))["pages"]) == 8


def test_evaluation_cannot_score_demo(tmp_path):
    from firefly.evaluation import evaluate

    with pytest.raises(ValueError, match="requires live"):
        evaluate(tmp_path / "missing.json", tmp_path / "out", load_config(ROOT / "config/demo.json"))


def test_character_rejects_contradictory_pass_flag(tmp_path):
    from firefly.models import CharacterCheck, Scan
    from firefly.pipeline import create_character

    class Images:
        def generate(self, instruction, destination, reference=None):
            Image.new("RGB", (16, 16), "white").save(destination)
            return {"provider": "unit-test"}

    class Critic:
        def generate(self, *args):
            return CharacterCheck(
                passed=True,
                species_matches=True,
                color_matches=True,
                frame_count=4,
                consistent_features=True,
                poses_match_context=True,
                notes="Four characters despite a contradictory passed flag",
                accessories_match=True,
                style_matches=True,
            )

    scan = Scan(
        species="rabbit", color="white", confidence=0.9, reason="test", ambiguous_color=False, bbox=[]
    )
    main = {"given_name": "Mimi", "visual": "folded ear"}
    with pytest.raises(ValueError, match="identity check"):
        create_character(scan, main, Images(), Critic(), tmp_path, {"image": {}, "max_character_repairs": 0})
    assert (tmp_path / "character-check.json").exists()
