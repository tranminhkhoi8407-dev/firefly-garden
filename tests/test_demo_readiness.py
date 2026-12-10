import copy
import json
import shutil

import pytest
from fastapi.testclient import TestClient

from firefly.config import ROOT, load_config
from firefly.demo_readiness import prepared_book_ready
from firefly.server import create_app


def test_offline_readiness_and_open_never_run_pipeline(tmp_path, monkeypatch):
    import firefly.server as server

    monkeypatch.setenv("OPENAI_API_KEY", "")
    monkeypatch.delenv("FIREFLY_ADMIN_TOKEN", raising=False)

    def forbidden(*args, **kwargs):
        pytest.fail("Opening prepared demo content must not invoke generation")

    monkeypatch.setattr(server, "run_batch", forbidden)
    with TestClient(create_app(load_config(ROOT / "config/demo.json"), tmp_path)) as client:
        assert client.get("/api/health").json()["openai_configured"] is False
        result = client.get("/api/demo/readiness").json()
        by_main = {
            r["main_id"]: r
            for r in result["photos"]
            if r["photo_id"] in {"rabbit-white", "cat-orange", "dog-brown", "duck-yellow", "turtle-brown"}
        }
        for main in ["mimi", "nori", "bobo"]:
            assert by_main[main]["status"] == "ready"
            book = client.get("/api/books/" + by_main[main]["book_id"]).json()
            assert book["result"]["mode"] == "demo"
            assert len(book["stories"]) == 4
            assert client.get(book["files_url"] + book["audio"]["pages"][0]["file"]).status_code == 200
        for main in ["lulu", "tilo"]:
            assert by_main[main]["status"] == "unavailable"
            assert by_main[main]["book_id"] is None
        assert not list((tmp_path / ".jobs").glob("*.json"))


@pytest.fixture
def prepared(tmp_path):
    source = next((ROOT / "samples/demo").glob("*/result.json")).parent
    target = tmp_path / "book"
    shutil.copytree(source, target)
    return target, json.loads((target / "result.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize(
    "damage", ["audio", "translation", "traversal", "manifest", "companion", "provenance"]
)
def test_incomplete_demo_is_not_ready(prepared, damage):
    folder, result = prepared
    assert prepared_book_ready(folder, result)
    manifest_file = folder / "audio-manifest.json"
    manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
    if damage == "audio":
        (folder / manifest["pages"][0]["file"]).write_bytes(b"")
    elif damage == "translation":
        (folder / result["story_files"]["fr-FR"]).unlink()
    elif damage == "traversal":
        result["character_file"] = "../outside.png"
        (folder.parent / "outside.png").write_bytes(b"outside")
    elif damage == "manifest":
        manifest["pages"].pop()
        manifest_file.write_text(json.dumps(manifest), encoding="utf-8")
    elif damage == "companion":
        (folder / "audio-manifest-character.json").write_text('{"pages":[]}', encoding="utf-8")
    else:
        (folder / "audio-provenance.json").write_text('{"manifest_sha256":"corrupt"}', encoding="utf-8")
    assert not prepared_book_ready(folder, result)


def test_live_mode_does_not_advertise_fixture_reuse(tmp_path):
    config = copy.deepcopy(load_config(ROOT / "config/demo.json"))
    config["mode"] = "live"
    with TestClient(create_app(config, tmp_path)) as client:
        result = client.get("/api/demo/readiness").json()
        assert result["mode"] == "live"
        assert all(r["book_id"] is None for r in result["photos"])
