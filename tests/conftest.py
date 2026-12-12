"""Hermetic tests: never read the developer's .env values and never reach a real API."""

import httpx
import pytest

# load_dotenv(override=False) never replaces a variable that already exists, so an empty value keeps the
# local .env (keys, gateway URL, model file) out of every test. A test that needs one sets it itself.
ISOLATED = ["OPENAI_API_KEY", "OPENAI_BASE_URL", "FIREFLY_MODELS", "COMPATIBLE_API_KEY", "COMPATIBLE_BASE_URL",
            "AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION", "FIREFLY_BUDGET_LEDGER", "FIREFLY_CONFIG",
            "FIREFLY_MAX_COST_USD"]


@pytest.fixture(autouse=True)
def _hermetic_environment(monkeypatch):
    for name in ISOLATED:
        monkeypatch.setenv(name, "")

    def no_network(self, request):
        raise RuntimeError(f"Real network request blocked in tests: {request.url.host}")

    monkeypatch.setattr(httpx.HTTPTransport, "handle_request", no_network)
