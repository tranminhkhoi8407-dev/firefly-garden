"""Restore only the exact, licensed photo bytes recorded in the test manifest."""

import hashlib
import json
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parent.parent


def main():
    folder = ROOT / "data/photos"
    rows = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))["images"]
    with httpx.Client(
        follow_redirects=True,
        timeout=90,
        headers={"User-Agent": "FireflyGarden/0.1 (https://github.com/AI-Engineer-Intern/Tran-Minh-Khoi)"},
    ) as client:
        for row in rows:
            path = folder / row["file"]
            if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == row["sha256"]:
                continue
            response = client.get(row["download_url"])
            response.raise_for_status()
            if hashlib.sha256(response.content).hexdigest() != row["sha256"]:
                raise ValueError(f"Source bytes changed for {row['id']}; review and relabel explicitly.")
            path.write_bytes(response.content)
            print("Restored", row["id"])


if __name__ == "__main__":
    main()
