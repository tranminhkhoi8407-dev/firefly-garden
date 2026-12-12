"""Prepare the local worker and YOLO weights. No paid provider calls."""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main():
    # --minimal: only what `python -m firefly run` needs (vision-API scan, no torch/YOLO download).
    minimal = "--minimal" in sys.argv[1:]
    python = ROOT / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    if not python.is_file():
        subprocess.run([sys.executable, "-m", "venv", str(ROOT / ".venv")], check=True)
    commands = [["-m", "pip", "install", "-r", "requirements.lock"]]
    if minimal:
        commands.append(["-m", "firefly", "doctor"])
    else:
        commands += [
            ["-m", "pip", "install", "-r", "requirements-scan.lock"],
            ["-m", "firefly", "doctor", "--config", "config/web.json", "--prepare-scan"],
        ]
    for args in commands:
        result = subprocess.run([str(python), *args], cwd=ROOT, check=False)
        if result.returncode:
            if "doctor" in args:
                print(
                    "Local preparation finished. Doctor lists any remaining API credentials or setup issues."
                )
            return result.returncode
    return 0


if __name__ == "__main__":
    sys.exit(main())
