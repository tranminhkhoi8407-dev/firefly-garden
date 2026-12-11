"""Private filesystem bridge for Express; credentials never pass through job JSON."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from .config import load_config
from .pipeline import run_photo
from .preflight import preflight
from .storage import now, write_json


def execute(request: dict) -> dict:
    config = load_config(request["config"])
    status_file = Path(request["status_file"])
    if request["action"] == "doctor":
        result = preflight(config)
        result["reference_photo"] = bool(config.get("reference_photo"))
        write_json(status_file, result)
        return result

    def notify(state):
        write_json(status_file, {**state, "updated_at": now()})

    try:
        result = run_photo(
            Path(request["photo"]),
            Path(request["output"]),
            config,
            stop_after="character" if request["action"] == "prepare" else None,
            notify=notify,
            personalization=request.get("personalization"),
            instance_id=request["id"],
        )
        if result["status"] == "interrupted" and result["step"] == "character":
            result = {**result, "status": "awaiting_name", "step": "name"}
        notify(result)
        return result
    except Exception as error:
        result = {
            "status": "failed",
            "step": "setup",
            "error": str(error) if isinstance(error, (ValueError, RuntimeError)) else type(error).__name__,
        }
        notify(result)
        return result


if __name__ == "__main__":
    result = execute(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")))
    sys.exit(1 if result.get("status") == "failed" else 0)
