
from firefly.config import ROOT, load_config, world
from firefly.storage import Budget, Checkpoints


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
    mains = [c for c in w["characters"] if c["role"] == "main"]
    assert {c["species"] for c in mains} == set(w["species"])
    # Supporting characters (brief: 3-5): the five garden friends, each with a name, slogan and skill.
    supporting = [c for c in w["characters"] if c["id"] in w["supporting_characters"]["ids"]]
    assert 3 <= len(supporting) <= 5 and all(c["given_name"] and c["skill"] for c in supporting)
    assert all(c["locales"]["en"]["slogan"] for c in supporting)
    assert len(w["areas"]) in (4, 5)  # one location with 4-5 areas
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


def test_ledger_records_every_call_and_never_stops_a_book(tmp_path):
    # No application spending ceiling: a book stops only when its content breaks a rule.
    budget = Budget(tmp_path / "ledger.json")
    first = budget.reserve(60.0, "one")
    budget.reserve(60.0, "two")
    budget.settle(first, 0.01, {"input_tokens": 100})
    summary = budget.summary()
    assert summary["calls"] == 2 and round(summary["estimated_committed_usd"], 2) == 60.01
    assert "limit_usd" not in summary


def test_ledger_is_shared_across_output_directories(tmp_path, monkeypatch):
    from firefly.config import budget_path

    monkeypatch.delenv("FIREFLY_BUDGET_LEDGER", raising=False)
    config = {"budget_ledger": str(tmp_path / "shared.json")}
    Budget(budget_path(config, tmp_path / "batch")).reserve(0.06, "batch-request")
    evaluation = Budget(budget_path(config, tmp_path / "evaluation"))
    evaluation.reserve(0.06, "evaluation-request")
    assert evaluation.summary()["calls"] == 2
