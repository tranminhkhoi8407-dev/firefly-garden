import httpx
import pytest

from firefly.config import load_config, world
from firefly.content import scan_photo
from firefly.models import Scan
from firefly.providers import ImageProvider, ProviderError, TextProvider
from firefly.storage import Budget, EventLog


@pytest.fixture(autouse=True)
def fake_provider_tests_ignore_the_workstations_pause(monkeypatch):
    # These tests use fake keys and intercepted transports; never remove the real pause file.
    monkeypatch.setattr("firefly.config.paid_api_paused", lambda: False)


def test_pause_blocks_text_image_and_voice_before_network_or_reservation(tmp_path, monkeypatch):
    from firefly.audio import VoiceProvider

    monkeypatch.setattr("firefly.config.paid_api_paused", lambda: True)
    cfg = load_config()
    budget = Budget(tmp_path / "ledger.json", 4)
    log = EventLog(tmp_path / "events.jsonl", "TEST")
    with pytest.raises(RuntimeError, match="paused locally"):
        TextProvider(cfg, log, budget).generate("TEST", Scan, "scan")
    with pytest.raises(RuntimeError, match="paused locally"):
        ImageProvider(cfg, log, budget).generate("TEST", tmp_path / "image.png")
    with pytest.raises(RuntimeError, match="paused locally"):
        VoiceProvider(cfg, log, budget).synthesize("Hello", "en", "marin", tmp_path / "voice.wav")
    assert budget.summary()["calls"] == 0


def test_unfilled_prompt_fails_before_a_paid_request():
    from firefly.providers import prompt

    with pytest.raises(ValueError, match="Unfilled prompt"):
        prompt("review", story={})


@pytest.mark.parametrize("step,effort", [("scan", "low"), ("review_en_0", "medium")])
def test_schema_request_and_usage_reconciliation(tmp_path, monkeypatch, step, effort):
    monkeypatch.setenv("OPENAI_API_KEY", "test-only-not-a-real-key")
    cfg = load_config()
    cfg["text"].update(reasoning_effort="low", review_reasoning_effort="medium")
    p = TextProvider(cfg, EventLog(tmp_path / "log.jsonl", "test"), Budget(tmp_path / "budget.json", 4))
    scan = Scan(
        species="rabbit",
        color="white",
        confidence=0.95,
        reason="visible ears",
        ambiguous_color=False,
        bbox=[0.1, 0.1, 0.9, 0.9],
    )

    def request(method, url, **kwargs):
        assert kwargs["json"]["text"]["format"]["strict"] is True
        assert kwargs["json"]["store"] is False
        assert kwargs["json"]["model"] == cfg["text"]["model"]
        assert kwargs["json"]["reasoning"]["effort"] == effort
        receipt = p.budget.reserve(0.02, "mock")
        data = {
            "status": "completed",
            "output": [
                {"type": "message", "content": [{"type": "output_text", "text": scan.model_dump_json()}]}
            ],
            "usage": {"input_tokens": 100, "output_tokens": 60},
        }
        return httpx.Response(200, json=data), receipt

    monkeypatch.setattr(p, "request", request)
    assert p.generate("instructions", Scan, step) == scan
    assert p.budget.summary()["estimated_committed_usd"] < 0.02


def test_unknown_not_forced_into_allowed_species(tmp_path):
    class Stub:
        def generate(self, *args):
            return Scan(
                species="horse",
                color="brown",
                confidence=0.99,
                reason="horse",
                ambiguous_color=False,
                bbox=[0.1, 0.1, 0.9, 0.9],
            )

    result = scan_photo(tmp_path / "unused.jpg", Stub(), world(), 0.75)
    assert result.species == "unknown" and result.color is None and result.bbox == []


def test_low_confidence_rejected(tmp_path):
    class Stub:
        def generate(self, *args):
            return Scan(
                species="rabbit",
                color="white",
                confidence=0.3,
                reason="occluded",
                ambiguous_color=False,
                bbox=[],
            )

    assert scan_photo(tmp_path / "unused.jpg", Stub(), world(), 0.75).species == "unknown"


def test_retries_are_bounded_and_redacted(tmp_path, monkeypatch):
    cfg = load_config()
    p = TextProvider(cfg, EventLog(tmp_path / "log.jsonl", "test"), Budget(tmp_path / "budget.json", 4))
    calls = []

    class Client:
        def __init__(self, *a, **kw):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def request(self, *args, **kwargs):
            calls.append(1)
            return httpx.Response(
                429, request=httpx.Request("POST", "https://example.com"), json={"secret": "never log me"}
            )

    monkeypatch.setattr("firefly.providers.httpx.Client", Client)
    monkeypatch.setattr("firefly.providers.time.sleep", lambda *_: None)
    with pytest.raises(ProviderError):
        p.request("POST", "https://example.com", step="test", reserve=0.01)
    assert len(calls) == cfg["max_retries"]
    assert "never log me" not in (tmp_path / "log.jsonl").read_text(encoding="utf-8")
    assert p.budget.summary()["calls"] == 3


def test_image_edits_keep_ordered_replayable_reference_bytes(tmp_path, monkeypatch):
    import base64

    from PIL import Image

    monkeypatch.setenv("OPENAI_API_KEY", "TEST-ONLY")
    cfg = load_config()
    provider = ImageProvider(
        cfg, EventLog(tmp_path / "events.jsonl", "TEST"), Budget(tmp_path / "budget.json", 4)
    )
    refs = [tmp_path / "main.png", tmp_path / "support.png"]
    for ref in refs:
        Image.new("RGB", (16, 16), "white").save(ref)

    def request(method, url, **kwargs):
        assert url.endswith("/images/edits")
        files = kwargs["files"]
        assert [row[1][0] for row in files] == ["main.png", "support.png"]
        assert all(row[0] == "image[]" and isinstance(row[1][1], bytes) for row in files)
        receipt = provider.budget.reserve(0.01, "TEST")
        return httpx.Response(
            200, json={"data": [{"b64_json": base64.b64encode(refs[0].read_bytes()).decode()}]}
        ), receipt

    monkeypatch.setattr(provider, "request", request)
    result = provider.generate("TEST", tmp_path / "out.png", refs)
    assert result["references"] == ["main.png", "support.png"] and not result["seed_supported"]
