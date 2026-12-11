import pytest

from firefly.config import ROOT, load_config, world
from firefly.storage import Budget, BudgetExceeded, Checkpoints


def test_atomic_json_retries_transient_windows_file_lock(tmp_path, monkeypatch):
    from pathlib import Path

    from firefly.storage import write_json

    original = Path.replace
    attempts = []

    def replace(source, destination):
        attempts.append(destination)
        if len(attempts) < 3:
            raise PermissionError("Transient sharing violation")
        return original(source, destination)

    monkeypatch.setattr(Path, "replace", replace)
    target = tmp_path / "state.json"
    write_json(target, {"status": "awaiting_name"})
    assert len(attempts) == 3 and "awaiting_name" in target.read_text()


def test_world_contract():
    w = world()
    assert len(w["species"]) == len(w["colors"]) == 5
    # Product demos may explore extra areas; the submission profile selects five.
    assert len(w["areas"]) >= 4
    mains = [c for c in w["characters"] if c["role"] == "main"]
    assert {c["species"] for c in mains} == set(w["species"])
    assert len([c for c in w["characters"] if c["role"] == "supporting"]) >= 3
    for c in w["characters"]:
        assert c["skill"] and c["value"]
        assert set(c["locales"]) == {"en", "vi", "fr-FR", "es-ES"}
        assert all(v["name"].startswith(v["species_noun"] + " ") for v in c["locales"].values())


def test_profiles():
    assert load_config()["mode"] == "live"
    all_b = load_config(ROOT / "config/all-bonuses.json")
    assert len(all_b["audio_languages"]) == 4 and all_b["alignment"]["required"]
    assert load_config(ROOT / "config/demo.json")["mode"] == "demo"


def test_checkpoint_detects_corruption(tmp_path):
    cp = Checkpoints(tmp_path, {})
    artifact = tmp_path / "story.json"
    artifact.write_text("one")
    cp.finish("story", "abc", [artifact])
    assert cp.valid("story", "abc")
    assert not cp.valid("story", "changed")
    artifact.write_text("corrupted")
    assert not cp.valid("story", "abc")


def test_budget_reserves_uncertain_calls(tmp_path):
    budget = Budget(tmp_path / "ledger.json", 0.1)
    first = budget.reserve(0.06, "one")
    with pytest.raises(BudgetExceeded):
        budget.reserve(0.06, "two")
    budget.settle(first, 0.01, {"input_tokens": 100})
    budget.reserve(0.06, "two")
    assert budget.summary()["calls"] == 2


def test_live_ceiling_is_shared_across_output_directories(tmp_path, monkeypatch):
    from firefly.config import budget_path

    monkeypatch.delenv("FIREFLY_BUDGET_LEDGER", raising=False)
    config = {"budget_ledger": str(tmp_path / "shared.json")}
    first = Budget(budget_path(config, tmp_path / "batch"), 0.1)
    evaluation = Budget(budget_path(config, tmp_path / "evaluation"), 0.1)
    first.reserve(0.06, "batch-request")
    with pytest.raises(BudgetExceeded):
        evaluation.reserve(0.06, "evaluation-request")
