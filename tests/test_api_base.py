"""Regression tests: every OpenAI-protocol client honours OPENAI_BASE_URL, and the key never leaks."""

import json
import re
from pathlib import Path

import httpx
import pytest

from firefly import config as cfg_module
from firefly import preflight
from firefly.config import ROOT, load_config, openai_base_url, openai_realtime_url
from firefly.models import Scan
from firefly.providers import ImageProvider, ProviderError, TextProvider

GATEWAY = "https://api.shopaikey.com/v1"
KEY = "sk-test-gateway-key-0123456789abcd"


class Stop(Exception):
    pass


class NullLog:
    def event(self, *a, **k):
        pass


@pytest.fixture
def gateway(monkeypatch):
    monkeypatch.setenv("OPENAI_BASE_URL", GATEWAY + "/")
    monkeypatch.setenv("OPENAI_API_KEY", KEY)
    monkeypatch.setattr(cfg_module, "paid_api_paused", lambda: False)


def test_base_url_default_custom_and_invalid(monkeypatch):
    monkeypatch.setenv("OPENAI_BASE_URL", "")
    assert openai_base_url() == "https://api.openai.com/v1"
    monkeypatch.setenv("OPENAI_BASE_URL", ' "https://api.shopaikey.com/v1/" ')
    assert openai_base_url() == GATEWAY
    assert openai_realtime_url("gpt-realtime-2.1-mini") == "wss://api.shopaikey.com/v1/realtime?model=gpt-realtime-2.1-mini"
    for bad in ["api.shopaikey.com/v1", "ftp://x/v1", "https://x/v1?apiKey=abc"]:
        monkeypatch.setenv("OPENAI_BASE_URL", bad)
        with pytest.raises(RuntimeError, match="OPENAI_BASE_URL"):
            openai_base_url()


def test_config_profiles_do_not_override_the_base_url(gateway):
    for profile in ["default.json", "web.json", "submission-lite.json", "all-bonuses.json"]:
        load_config(ROOT / "config" / profile)
        assert openai_base_url() == GATEWAY


def test_text_and_image_clients_use_the_gateway(gateway, tmp_path):
    config = load_config(ROOT / "config/submission-lite.json")
    config["text"]["provider"] = "openai"
    seen = []

    def capture(self, method, url, **kwargs):
        seen.append((url, kwargs.get("headers", {}).get("Authorization")))
        raise Stop

    for provider, call in [
        (TextProvider, lambda p: p.generate("hi", Scan, "step")),
        (ImageProvider, lambda p: p.generate("hi", tmp_path / "a.png")),
    ]:
        p = provider(config, NullLog(), None)
        p.request = capture.__get__(p)
        with pytest.raises(Stop):
            call(p)
    ref = tmp_path / "ref.png"
    from PIL import Image

    Image.new("RGB", (8, 8)).save(ref)
    p = ImageProvider(config, NullLog(), None)
    p.request = capture.__get__(p)
    with pytest.raises(Stop):
        p.generate("hi", tmp_path / "b.png", ref)
    assert [u for u, _ in seen] == [f"{GATEWAY}/responses", f"{GATEWAY}/images/generations", f"{GATEWAY}/images/edits"]
    assert all(auth == f"Bearer {KEY}" for _, auth in seen)


def test_no_hardcoded_openai_endpoints():
    """Only the default constant may name api.openai.com; every client derives from openai_base_url()."""
    hits = []
    for path in [*Path(ROOT / "firefly").glob("*.py"), *Path(ROOT / "scripts").glob("*.py"), ROOT / "server.ts"]:
        for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if re.search(r"(https|wss)://api\.openai\.com", line) and "DEFAULT" not in line and "||" not in line:
                if "platform.openai.com" not in line:
                    hits.append(f"{path.name}:{n}")
    assert not hits, hits


class FakeResponse:
    def __init__(self, status, body):
        self.status_code, self._body = status, body

    def json(self):
        return self._body


def test_doctor_key_check_uses_gateway_and_never_leaks_key(gateway, monkeypatch, tmp_path):
    monkeypatch.setattr(preflight, "ROOT", tmp_path)  # No .env here: values come from the environment.
    calls = []

    def fake_get(url, headers, timeout):
        calls.append(url)
        return FakeResponse(401, {"error": {"message": f"Incorrect API key provided: {KEY}"}})

    monkeypatch.setattr(httpx, "get", fake_get)
    result = preflight.check_openai_key()
    assert calls == [f"{GATEWAY}/models"]
    assert result["ok"] is False and result["status"] == 401 and "api.shopaikey.com" in result["error"]
    assert result["base_url"] == GATEWAY
    dumped = json.dumps(result)
    assert KEY not in dumped and KEY[:-4] not in dumped and "[key]" in dumped


def test_doctor_reports_models_the_key_cannot_call(gateway, monkeypatch, tmp_path):
    monkeypatch.setattr(preflight, "ROOT", tmp_path)
    config = load_config(ROOT / "config/submission-lite.json")
    config["text"]["provider"] = "openai"
    listed = {"data": [{"id": config["text"]["model"]}, {"id": config["image"]["model"] + "-1k"}]}
    monkeypatch.setattr(httpx, "get", lambda url, headers, timeout: FakeResponse(200, listed))
    result = preflight.check_openai_key(config)
    assert result["ok"] is True and result["models"]["text"] == "available"
    assert set(result["missing_models"]) == {"image", "voice"}
    assert config["image"]["model"] + "-1k" in result["similar_models"]["image"]


def test_official_401_explains_gateway_base_url(monkeypatch, tmp_path):
    monkeypatch.setattr(preflight, "ROOT", tmp_path)
    monkeypatch.setenv("OPENAI_BASE_URL", "")
    monkeypatch.setenv("OPENAI_API_KEY", KEY)
    monkeypatch.setattr(httpx, "get", lambda url, headers, timeout: FakeResponse(401, {}))
    result = preflight.check_openai_key()
    assert "OPENAI_BASE_URL" in result["error"] and result["base_url"] == "https://api.openai.com/v1"


def test_pause_switch_still_blocks_paid_requests_with_a_gateway(monkeypatch):
    monkeypatch.setenv("OPENAI_BASE_URL", GATEWAY)
    monkeypatch.setenv("OPENAI_API_KEY", KEY)
    monkeypatch.setenv("FIREFLY_PAID_API_PAUSED", "1")
    config = load_config(ROOT / "config/submission-lite.json")
    config["text"]["provider"] = "openai"
    with pytest.raises(RuntimeError, match="paused"):
        TextProvider(config, NullLog(), None).generate("hi", Scan, "step")


def test_realtime_handshake_401_is_not_retried(gateway, monkeypatch, tmp_path):
    from websockets.exceptions import InvalidStatus

    from firefly import audio

    class Resp:
        status_code = 401

    attempts, settled = [], []

    def refuse(url, **kwargs):
        attempts.append(url)
        raise InvalidStatus(Resp())

    import websockets.sync.client as client

    monkeypatch.setattr(client, "connect", refuse)

    class Budget:
        def reserve(self, amount, step):
            return "r"

        def settle(self, receipt, cost):
            settled.append(cost)

    class Log(NullLog):
        def span(self, *a, **k):
            import contextlib

            return contextlib.nullcontext()

    config = load_config(ROOT / "config/submission-lite.json")
    voice = audio.VoiceProvider(config, Log(), Budget())
    with pytest.raises(ProviderError, match="HTTP 401"):
        voice._realtime("Hello", "en", "marin", tmp_path / "x.wav")
    assert attempts == ["wss://api.shopaikey.com/v1/realtime?model=" + config["voice"]["model"]]
    assert settled == [0]


def test_model_overlay_applies_to_every_profile(monkeypatch):
    monkeypatch.setenv("FIREFLY_MODELS", "config/models/shopaikey.json")
    for profile in ["default.json", "web.json", "submission-lite.json"]:
        config = load_config(ROOT / "config" / profile)
        assert config["text"]["model"] == "gpt-5.1" and config["voice"]["provider"] == "edge_tts"
        assert config["image"]["model"] == "gpt-image-2.6-sunburst-1k" and config["image"]["usd_per_image"] == 0.24
        assert config["model_overlay"] == "config/models/shopaikey.json"
        assert config["languages"] and config["voice"]["sample_rate"] == 24000  # Profile values survive.
        assert config["voice"]["voices"]["vi"] == "vi-VN-HoaiMyNeural"
    monkeypatch.setenv("FIREFLY_MODELS", "config/models/missing.json")
    with pytest.raises(ValueError, match="missing file"):
        load_config()
    monkeypatch.setenv("FIREFLY_MODELS", "")
    assert "model_overlay" not in load_config()


def _wav_bytes(seconds=1.0, amplitude=3000):
    import io
    import math
    import wave

    buf = io.BytesIO()
    with wave.open(buf, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(24000)
        f.writeframes(b"".join(int(amplitude * math.sin(i / 8)).to_bytes(2, "little", signed=True)
                               for i in range(int(24000 * seconds))))
    return buf.getvalue()


class FakeBudget:
    def __init__(self):
        self.settled = []

    def reserve(self, amount, step):
        return "r"

    def settle(self, receipt, cost, usage=None):
        self.settled.append(cost)


class FakeHTTP:
    def __init__(self, content, ctype="audio/wav", status=200):
        self.content, self.status_code = content, status
        self.headers = {"content-type": ctype}


def test_speech_adapter_uses_gateway_and_rejects_silence(gateway, monkeypatch, tmp_path):
    from firefly import audio

    monkeypatch.setenv("FIREFLY_MODELS", "config/models/shopaikey.json")
    config = load_config(ROOT / "config/submission-lite.json")
    config["voice"].update(provider="openai_tts", model="gpt-4o-mini-tts")
    calls = []
    replies = [_wav_bytes(amplitude=0), _wav_bytes(1.5)]  # First silent (retried), then real speech.

    def fake_request(self, method, url, **kwargs):
        calls.append((url, kwargs["json"]))
        return FakeHTTP(replies.pop(0)), "r"

    monkeypatch.setattr(audio.VoiceProvider, "request", fake_request)
    budget = FakeBudget()
    meta = audio.VoiceProvider(config, NullLog(), budget)._speech("Chào bé!", "vi", "marin", tmp_path / "a.wav")
    assert [u for u, _ in calls] == [f"{GATEWAY}/audio/speech"] * 2
    body = calls[0][1]
    assert body["model"] == "gpt-4o-mini-tts" and body["voice"] == "marin" and body["instructions"]
    assert meta["provider"] == "openai_tts" and meta["verbatim_check"] is None
    assert (tmp_path / "a.wav").exists() and budget.settled[-1] > 0

    monkeypatch.setattr(audio.VoiceProvider, "request", lambda self, *a, **k: (FakeHTTP(b'{"error":1}', "application/json"), "r"))
    with pytest.raises(ProviderError, match="JSON instead of audio"):
        audio.VoiceProvider(config, NullLog(), FakeBudget())._speech("Hi", "en", "marin", tmp_path / "b.wav")


def test_image_url_reply_and_per_image_price(gateway, monkeypatch, tmp_path):
    import io

    from PIL import Image

    from firefly import providers

    monkeypatch.setenv("FIREFLY_MODELS", "config/models/shopaikey.json")
    config = load_config(ROOT / "config/submission-lite.json")
    png = io.BytesIO()
    Image.new("RGB", (4, 4), "white").save(png, "PNG")

    class Reply:
        def json(self):
            return {"data": [{"url": "https://cdn.example/img.png"}], "usage": {"output_tokens": 10}}

    class Client:
        def __init__(self, **k):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def get(self, url):
            assert url == "https://cdn.example/img.png"
            return type("R", (), {"is_error": False, "content": png.getvalue(), "status_code": 200})()

    monkeypatch.setattr(providers.ImageProvider, "request", lambda self, *a, **k: (Reply(), "r"))
    monkeypatch.setattr(providers.httpx, "Client", Client)
    budget = FakeBudget()
    providers.ImageProvider(config, NullLog(), budget).generate("rabbit", tmp_path / "c.png")
    assert (tmp_path / "c.png").read_bytes() == png.getvalue() and budget.settled == [0.24]


def test_book_estimate_uses_gateway_image_price(monkeypatch):
    import importlib.util

    spec = importlib.util.spec_from_file_location("rebuild", ROOT / "scripts/rebuild_library.py")
    rebuild = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(rebuild)
    monkeypatch.setenv("FIREFLY_MODELS", "config/models/shopaikey.json")
    low, high = rebuild.book_estimate(load_config(ROOT / "config/web.json"), "full")
    assert 11 * 0.24 < low < high and high > 16 * 0.24
    monkeypatch.setenv("FIREFLY_MODELS", "")
    assert rebuild.book_estimate(load_config(ROOT / "config/web.json"), "full")[1] < 2


def test_checker_model_only_for_quality_gates(gateway, monkeypatch):
    monkeypatch.setenv("FIREFLY_MODELS", "config/models/shopaikey.json")
    config = load_config(ROOT / "config/submission-lite.json")
    sent = {}

    def capture(self, method, url, **kwargs):
        sent[kwargs["step"]] = kwargs["json"]
        raise Stop

    for step in ["story_api", "translate_vi", "appearance_api", "review_en_0", "back_translate_vi",
                 "character_identity", "scene_identity_3"]:
        p = TextProvider(config, NullLog(), None)
        p.request = capture.__get__(p)
        with pytest.raises(Stop):
            p.generate("hi", Scan, step)
    creative = {s: sent[s] for s in ["story_api", "translate_vi", "appearance_api"]}
    portrait = sent.pop("character_identity")
    assert portrait["model"] == "gpt-5.1"  # The cheap checker passed a photo-like portrait as 3D clay.
    checks = {s: sent[s] for s in sent if s not in creative and s != "review_en_0"}
    assert all(b["model"] == "gpt-5.1" and b["reasoning"] == {"effort": "none"} for b in creative.values())
    assert all(b["model"] == "gpt-4.1-mini" and "reasoning" not in b for b in checks.values())
    # Story/translation reviews stay on the strong model (review_model_steps), with low reasoning effort.
    assert sent["review_en_0"]["model"] == "gpt-5.1" and sent["review_en_0"]["reasoning"] == {"effort": "low"}


def test_429_is_settled_at_zero_and_reports_status(gateway, monkeypatch, tmp_path):
    from firefly import providers
    from firefly.storage import Budget, EventLog

    monkeypatch.setattr(providers.time, "sleep", lambda s: None)
    reply = httpx.Response(429, json={"error": {"message": f"no channel for {KEY}"}},
                           request=httpx.Request("POST", GATEWAY + "/audio/speech"))
    monkeypatch.setattr(httpx.Client, "request", lambda self, *a, **k: reply)
    config = load_config(ROOT / "config/submission-lite.json")
    budget = Budget(tmp_path / "ledger.json", 4)
    log = EventLog(tmp_path / "events.jsonl", "t")
    p = providers.HTTPProvider(config, log, budget)
    with pytest.raises(ProviderError, match="last HTTP 429"):
        p.request("POST", GATEWAY + "/audio/speech", step="tts_api", reserve=0.02, headers={"Authorization": f"Bearer {KEY}"})
    entries = json.loads((tmp_path / "ledger.json").read_text())["entries"]
    assert entries and all(e["charged_usd"] == 0 for e in entries)
    events = (tmp_path / "events.jsonl").read_text()
    assert "refused_not_billed" in events and "no channel for [key]" in events and KEY not in events


@pytest.mark.parametrize("route,model,path,voice", [
    ("openai", "tts-1-hd", "/tts/openai/speech", "nova"),
    ("google", "gemini-3.8-flash-tts", "/tts/google/generations", "Sulafat"),
])
def test_gateway_tts_routes_download_link_and_map_voices(gateway, monkeypatch, tmp_path, route, model, path, voice):
    from firefly import audio

    monkeypatch.setenv("FIREFLY_MODELS", "config/models/shopaikey.json")
    config = load_config(ROOT / "config/submission-lite.json")
    config["voice"].update(route=route, model=model)
    sent, fetched = [], []

    class Reply:
        def json(self):
            return {"url": "https://s3.example/a.wav", "mimeType": "audio/wav"}

    def fake_request(self, method, url, **kwargs):
        sent.append((url, kwargs["json"], kwargs["headers"]["Authorization"]))
        return Reply(), "r"

    class Client:
        def __init__(self, **k):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def get(self, url):
            fetched.append(url)
            return type("R", (), {"is_error": False, "content": _wav_bytes(1.2), "status_code": 200})()

    monkeypatch.setattr(audio.VoiceProvider, "request", fake_request)
    monkeypatch.setattr(audio.httpx, "Client", Client)
    budget = FakeBudget()
    meta = audio.VoiceProvider(config, NullLog(), budget)._gateway_tts("Chào bé!", "vi", "marin", tmp_path / "v.wav")
    url, body, auth = sent[0]
    assert url == "https://api.shopaikey.com" + path and auth == f"Bearer {KEY}"
    assert body["model"] == model and body["voice"] == voice and "Chào bé!" in body.values()
    assert fetched == ["https://s3.example/a.wav"] and (tmp_path / "v.wav").exists()
    assert meta["voice"] == voice and meta["requested_voice"] == "marin" and budget.settled[-1] >= 0


def test_gateway_voice_maps_keep_each_book_cast_distinct():
    data = json.loads((ROOT / "config/models/shopaikey.json").read_text(encoding="utf-8"))
    cast_voices = {p["openai_voice"] for p in json.loads(
        (ROOT / "config/character-voices.json").read_text(encoding="utf-8"))["profiles"].values()}
    for route, mapping in data["voice"]["voice_maps"].items():
        assert cast_voices | {"marin", "cedar"} <= set(mapping), route
        for main in cast_voices:  # narrator, supporting friend and the main character never share a voice
            assert len({mapping["marin"], mapping["cedar"], mapping[main]}) == 3, (route, main)


def test_spending_ceiling_comes_from_env(monkeypatch):
    from firefly.config import load_config

    assert load_config("config/submission-lite.json")["max_cost_usd"] == 4.0
    monkeypatch.setenv("FIREFLY_MAX_COST_USD", "9.5")
    assert load_config("config/submission-lite.json")["max_cost_usd"] == 9.5
    for bad in ["0", "-1", "ten"]:
        monkeypatch.setenv("FIREFLY_MAX_COST_USD", bad)
        with pytest.raises(ValueError):
            load_config("config/submission-lite.json")


def test_gateway_500_bursts_back_off_by_config(gateway, monkeypatch, tmp_path):
    from firefly import providers
    from firefly.storage import Budget, EventLog

    waits = []
    monkeypatch.setattr(providers.time, "sleep", waits.append)
    monkeypatch.setattr(providers.random, "uniform", lambda a, b: 0)
    request = httpx.Request("POST", GATEWAY + "/responses")
    replies = [httpx.Response(500, json={"error": {"message": "Database error"}}, request=request)] * 3
    replies.append(httpx.Response(200, json={"ok": True}, request=request))
    monkeypatch.setattr(httpx.Client, "request", lambda self, *a, **k: replies.pop(0))
    monkeypatch.setenv("FIREFLY_MODELS", "config/models/shopaikey.json")
    config = load_config(ROOT / "config/submission-lite.json")
    p = providers.HTTPProvider(config, EventLog(tmp_path / "e.jsonl", "t"), Budget(tmp_path / "l.json", 4))
    response, _ = p.request("POST", GATEWAY + "/responses", step="story_api", reserve=0.01)
    assert response.status_code == 200 and waits == [5, 10, 20]
    monkeypatch.setenv("FIREFLY_MODELS", "")
    assert load_config(ROOT / "config/submission-lite.json").get("retry_base_seconds", 1) == 1  # OpenAI default.
