from __future__ import annotations

import hashlib
import json
import os
import threading
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

_lock = threading.RLock()


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def digest(value) -> str:
    raw = (
        value
        if isinstance(value, bytes)
        else json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    )
    return hashlib.sha256(raw).hexdigest()


def write_json(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(path.name + f".{os.getpid()}.{threading.get_ident()}.tmp")
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    # A Windows reader/virus scanner can briefly hold the destination open.
    # Retry the same atomic replacement, never re-run a paid generation step.
    for attempt in range(6):
        try:
            temp.replace(path)
            break
        except PermissionError:
            if attempt == 5:
                raise
            time.sleep(0.01 * 2**attempt)


class EventLog:
    def __init__(self, path: Path, photo: str):
        self.path, self.photo = path, photo

    def event(self, step: str, event: str, **details):
        # Never log request headers or raw exceptions that might embed a credential.
        row = {"at": now(), "photo": self.photo, "step": step, "event": event, **details}
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with _lock, self.path.open("a", encoding="utf-8") as f:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")

    @contextmanager
    def span(self, step: str, **details):
        start = time.monotonic()
        self.event(step, "start", **details)
        try:
            yield
        except Exception as exc:
            self.event(
                step,
                "error",
                duration_seconds=round(time.monotonic() - start, 3),
                error_type=type(exc).__name__,
                **details,
            )
            raise
        else:
            self.event(step, "end", duration_seconds=round(time.monotonic() - start, 3), **details)


class Checkpoints:
    def __init__(self, folder: Path, config: dict):
        self.folder = folder
        self.path = folder / "checkpoints.json"
        self.data = json.loads(self.path.read_text(encoding="utf-8")) if self.path.exists() else {}

    def valid(self, step: str, key: str) -> bool:
        record = self.data.get(step, {})
        if record.get("key") != key or record.get("status") != "complete":
            return False
        for name, sha in record.get("artifacts", {}).items():
            file = self.folder / name
            if not file.is_file() or digest(file.read_bytes()) != sha:
                return False
        return bool(record.get("artifacts"))

    def finish(self, step: str, key: str, files: list[Path]):
        self.data[step] = {
            "key": key,
            "status": "complete",
            "at": now(),
            "artifacts": {f.relative_to(self.folder).as_posix(): digest(f.read_bytes()) for f in files},
        }
        write_json(self.path, self.data)


class BudgetExceeded(RuntimeError):
    pass


class Budget:
    """Conservative application ledger, not an account-wide billing limit.

    Use a process lock on the ledger; reserve before a request. Unknown outcomes
    remain charged at the reservation. Usage reconciliation only releases known excess.
    """

    def __init__(self, path: Path, limit: float):
        self.path, self.limit = path, limit
        self.path.parent.mkdir(parents=True, exist_ok=True)

    @contextmanager
    def locked(self):
        from filelock import FileLock

        with _lock, FileLock(str(self.path.with_suffix(".lock"))):
            data = (
                json.loads(self.path.read_text(encoding="utf-8")) if self.path.exists() else {"entries": []}
            )
            yield data
            write_json(self.path, data)

    def reserve(self, amount: float, label: str) -> str:
        import uuid

        with self.locked() as data:
            used = sum(e["charged_usd"] for e in data["entries"])
            if used + amount > self.limit + 1e-9:
                raise BudgetExceeded(
                    f"Application budget would exceed ${self.limit:.2f}; estimated committed ${used:.4f}. Resume after reviewing budget-ledger.json."
                )
            uid = uuid.uuid4().hex
            data["entries"].append(
                {
                    "id": uid,
                    "at": now(),
                    "label": label,
                    "reserved_usd": amount,
                    "charged_usd": amount,
                    "status": "reserved",
                }
            )
        return uid

    def settle(self, uid: str, actual: float | None, usage: dict | None = None):
        with self.locked() as data:
            entry = next(e for e in data["entries"] if e["id"] == uid)
            entry.update(status="estimated" if actual is None else "metered", usage=usage or {})
            if actual is not None:
                entry["charged_usd"] = actual

    def summary(self):
        with self.locked() as data:
            return {
                "limit_usd": self.limit,
                "estimated_committed_usd": sum(e["charged_usd"] for e in data["entries"]),
                "calls": len(data["entries"]),
                "billing_authority": "provider dashboard; this app cannot observe other applications",
            }
