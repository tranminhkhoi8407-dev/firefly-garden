from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .config import ROOT, load_config


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(
        prog="firefly",
        description="Firefly Garden: photo → character → 8-page story → four languages → page audio",
    )
    sub = parser.add_subparsers(dest="command", required=True)
    doctor = sub.add_parser("doctor", help="Check local prerequisites without any paid API request")
    doctor.add_argument("--config", type=Path, default=ROOT / "config/default.json")
    doctor.add_argument(
        "--prepare-scan", action="store_true", help="Download configured YOLO weights; no paid API request"
    )
    doctor.add_argument(
        "--prepare-alignment",
        action="store_true",
        help="Download/load local alignment weights before any paid run",
    )
    run = sub.add_parser("run", help="Run/resume a batch without manual intermediate steps")
    run.add_argument("photos", nargs="+", type=Path)
    run.add_argument("--config", type=Path, default=ROOT / "config/default.json")
    run.add_argument("--output", type=Path, default=ROOT / "outputs/live")
    run.add_argument(
        "--topic",
        choices=["kindness", "courage", "curiosity", "creativity", "perseverance"],
        help="Choose a theme; each input gets a stable varied situation",
    )
    run.add_argument(
        "--stop-after", help="Controlled interruption for resume demonstration, e.g. story or translate_vi"
    )
    serve = sub.add_parser("serve", help="Serve the web app and local API")
    serve.add_argument("--host", default="127.0.0.1")
    serve.add_argument("--port", default=8000, type=int)
    serve.add_argument("--config", type=Path, default=ROOT / "config/demo.json")
    serve.add_argument("--output", type=Path, default=ROOT / "outputs/web")
    evaluate = sub.add_parser("evaluate", help="Measure real scan performance; demo mode is forbidden")
    evaluate.add_argument("--config", type=Path, default=ROOT / "config/default.json")
    evaluate.add_argument("--manifest", type=Path, default=ROOT / "data/photos/manifest.json")
    evaluate.add_argument("--output", type=Path, default=ROOT / "outputs/evaluation")
    args = parser.parse_args()
    if args.command == "doctor":
        from .preflight import preflight

        config = load_config(args.config)
        if args.prepare_scan and config.get("scan", {}).get("provider") == "yolo":
            from .scan import detector

            target = Path(config["scan"]["model"])
            target.parent.mkdir(parents=True, exist_ok=True)
            # Ultralytics downloads recognized asset names into the requested path.
            detector(str(target.resolve()))
        result = preflight(config)
        if args.prepare_alignment:
            from .audio import Aligner

            alignment = load_config(args.config)["alignment"]
            if alignment["provider"] == "whisper":
                try:
                    Aligner(alignment).prepare()
                    if fallback_model := alignment.get("fallback_model"):
                        Aligner({**alignment, "model": fallback_model}).prepare()
                    result["alignment_weights_ready"] = True
                except Exception as exc:
                    result["ok"] = False
                    result["errors"].append(f"Alignment preparation failed: {type(exc).__name__}")
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0 if result["ok"] else 1
    if args.command == "run":
        from .pipeline import run_batch

        paths = []
        for path in args.photos:
            paths.extend(
                sorted(f for f in path.iterdir() if f.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})
            ) if path.is_dir() else paths.append(path)
        config = load_config(args.config)
        if args.topic:
            config["story_topic"] = args.topic
        result = run_batch(paths, args.output, config, args.stop_after)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 2 if result["failed"] or result["interrupted"] else 0
    if args.command == "serve":
        import uvicorn

        from .server import create_app

        uvicorn.run(create_app(load_config(args.config), args.output), host=args.host, port=args.port)
        return 0
    if args.command == "evaluate":
        from .evaluation import evaluate

        print(
            json.dumps(
                evaluate(args.manifest, args.output, load_config(args.config)), ensure_ascii=False, indent=2
            )
        )
        return 0


if __name__ == "__main__":
    sys.exit(main())
