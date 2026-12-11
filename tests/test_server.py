import io

from fastapi.testclient import TestClient
from PIL import Image

from firefly.config import ROOT, load_config
from firefly.server import create_app


def test_health_and_settings_never_reveal_key(tmp_path, monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "test-private-value")
    with TestClient(create_app(load_config(ROOT / "config/demo.json"), tmp_path)) as client:
        assert client.get("/api/health").json()["openai_configured"] is True
        assert "test-private-value" not in client.get("/api/settings").text


def test_upload_validation_and_normalization(tmp_path, monkeypatch):
    monkeypatch.delenv("FIREFLY_ADMIN_TOKEN", raising=False)
    with TestClient(create_app(load_config(ROOT / "config/demo.json"), tmp_path)) as client:
        assert (
            client.post("/api/uploads", files={"file": ("bad.jpg", b"garbage", "image/jpeg")}).status_code
            == 400
        )
        image = Image.new("RGBA", (35, 25), (100, 60, 20, 255))
        buf = io.BytesIO()
        image.save(buf, "PNG")
        response = client.post("/api/uploads", files={"file": ("photo.png", buf.getvalue(), "image/png")})
        assert response.status_code == 200
        row = response.json()
        saved = Image.open(tmp_path / ".uploads" / (row["id"] + ".jpg"))
        assert saved.mode == "RGB" and not saved.getexif()
        assert client.get(row["url"]).status_code == 200


def test_mutation_auth_origin_and_unknown_photo(tmp_path, monkeypatch):
    monkeypatch.setenv("FIREFLY_ADMIN_TOKEN", "adult-test-token")
    with TestClient(create_app(load_config(ROOT / "config/demo.json"), tmp_path)) as client:
        assert client.post("/api/jobs", json={"photo_ids": ["missing"]}).status_code == 401
        headers = {"X-Admin-Token": "adult-test-token"}
        assert (
            client.post(
                "/api/jobs",
                headers={**headers, "Origin": "https://attacker.example"},
                json={"photo_ids": ["missing"]},
            ).status_code
            == 403
        )
        assert client.post("/api/jobs", headers=headers, json={"photo_ids": ["../../etc"]}).status_code == 400
        assert client.get("/api/books/missing/files/../../.env").status_code == 404
