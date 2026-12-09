"""One-command local setup and launch, with no paid API call during setup."""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import venv
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def run(command):
    subprocess.run([str(x) for x in command], cwd=ROOT, check=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--live", action="store_true", help="Install alignment and serve live profile; key stays in .env"
    )
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument(
        "--no-install", action="store_true", help="Reuse dependencies and existing frontend build"
    )
    args = parser.parse_args()
    environment = ROOT / ".venv"
    if not environment.exists():
        venv.create(environment, with_pip=True)
    python = environment / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        raise SystemExit("Install Node.js 22.12+ (or 24 LTS), including npm, then rerun this command.")
    if not args.no_install:
        run([python, "-m", "pip", "install", "-r", ROOT / "requirements.lock"])
        run([python, "-m", "pip", "install", "-e", ".", "--no-deps"])
        if args.live:
            run([python, "-m", "pip", "install", "-r", ROOT / "requirements-alignment.lock"])
        subprocess.run([npm, "ci", "--no-audit", "--no-fund"], cwd=ROOT / "frontend", check=True)
        subprocess.run([npm, "run", "build"], cwd=ROOT / "frontend", check=True)
    profile = "default" if args.live else "demo"
    print(f"Open http://127.0.0.1:{args.port} - {profile} mode", flush=True)
    run([python, "-m", "firefly", "serve", "--config", ROOT / f"config/{profile}.json", "--port", args.port])


if __name__ == "__main__":
    main()
