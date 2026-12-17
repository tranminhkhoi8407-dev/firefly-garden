from __future__ import annotations

import argparse
import json
import os
import sys
from datetime import datetime
from pathlib import Path

from .config import ROOT, load_config

DEFAULT_RUN_CONFIG = ROOT / "config/submission-lite.json"


class RunLog:
    """Readable progress on the terminal and in <output>/run.log (events.jsonl stays the detail log)."""

    def __init__(self, output: Path):
        output.mkdir(parents=True, exist_ok=True)
        self.path = output / "run.log"
        self.last: dict[str, tuple] = {}

    def __call__(self, message: str):
        line = f"{datetime.now().astimezone().isoformat(timespec='seconds')}  {message}"
        print(line, flush=True)
        with self.path.open("a", encoding="utf-8") as f:
            f.write(line + "\n")

    def progress(self, order: dict[str, int], total: int):
        def notify(state: dict):
            name = state.get("input_name", "?")
            key = (state.get("step"), state.get("status"))
            if self.last.get(name) == key:
                return
            self.last[name] = key
            detail = f" - {state['error']}" if state.get("error") else ""
            self(f"[{order.get(name, '?')}/{total}] {name}: {state.get('step')} {state.get('status')}{detail}")

        return notify


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(
        prog="firefly",
        description="Firefly Garden: photo → character → 8-page story → four languages → page audio",
    )
    sub = parser.add_subparsers(dest="command", required=True)
    doctor = sub.add_parser("doctor", help="Check local prerequisites without any paid API request")
    doctor.add_argument("--config", type=Path, default=DEFAULT_RUN_CONFIG)
    doctor.add_argument(
        "--prepare-scan", action="store_true", help="Download configured YOLO weights; no paid API request"
    )
    doctor.add_argument(
        "--prepare-alignment",
        action="store_true",
        help="Download/load local alignment weights before any paid run",
    )
    doctor.add_argument(
        "--check-key", action="store_true", help="Verify the OpenAI key with a free request (GET /v1/models)"
    )
    paid = sub.add_parser("paid", help="Show or switch the local paid-API safety pause (no API request)")
    paid.add_argument("state", nargs="?", choices=["on", "off", "status"], default="status",
                      help="on = allow paid requests, off = pause them again")
    run = sub.add_parser("run", help="Run/resume a batch without manual intermediate steps")
    run.add_argument("photos", nargs="+", type=Path, help="Photo files and/or folders of photos")
    run.add_argument("--config", type=Path, default=DEFAULT_RUN_CONFIG)
    run.add_argument("--output", type=Path, default=ROOT / "outputs/live")
    run.add_argument(
        "--topic",
        choices=["auto", "kindness", "courage", "curiosity", "creativity", "perseverance"],
        help="Theme for every photo; 'auto' uses each main character's own value (the lite default)",
    )
    run.add_argument(
        "--stop-after", help="Controlled interruption for resume demonstration, e.g. story or translate_vi"
    )
    serve = sub.add_parser("serve", help="Serve the web app and local API")
    serve.add_argument("--host", default="127.0.0.1")
    serve.add_argument("--port", default=8000, type=int)
    serve.add_argument("--config", type=Path, default=ROOT / "config/demo.json")
    serve.add_argument("--output", type=Path, default=ROOT / "outputs/web")
    character = sub.add_parser(
        "character", help="Generate portraits for species:color pairs without a photo (Part B check)"
    )
    character.add_argument("pairs", nargs="*", help="species:color, e.g. duck:black turtle:white")
    character.add_argument("--all", action="store_true", help="All 25 species x color pairs")
    character.add_argument("--config", type=Path, default=DEFAULT_RUN_CONFIG)
    character.add_argument("--output", type=Path, default=ROOT / "outputs/characters")
    character.add_argument("--yes", action="store_true", help="Skip the paid-request confirmation")
    budget = sub.add_parser("budget", help="Show the local spending estimate, optionally archive it")
    budget.add_argument("--config", type=Path, default=DEFAULT_RUN_CONFIG)
    budget.add_argument(
        "--archive", action="store_true", help="Rename the current ledger (kept, not deleted) and start fresh"
    )
    evaluate = sub.add_parser("evaluate", help="Measure real scan performance; demo mode is forbidden")
    evaluate.add_argument("--config", type=Path, default=DEFAULT_RUN_CONFIG)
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
        if args.check_key and config["mode"] == "live":
            from .config import paid_api_paused
            from .preflight import check_openai_key, configured_models

            # The pause is a deliberate switch, not a broken prerequisite: report it, but let the key verdict show.
            if paid_api_paused():
                result["errors"] = [e for e in result["errors"] if not e.startswith("Paid API requests are paused")]
                result["notes"] = ["Paid API is paused (safety switch). `python -m firefly paid on` lifts it; "
                                   "scripts/run_test_plan.py lifts it only while it runs."]
            result["openai_key"] = key = check_openai_key(config)
            if not key["ok"]:
                result["errors"].append(f"API key check failed: {key['error']}")
            if key.get("warning"):
                result["errors"].append(key["warning"])
            if key.get("missing_models"):
                result["errors"].append(
                    "The key cannot call these configured models (not in GET /models): "
                    + ", ".join(f"{role}={model}" for role, model in key["missing_models"].items())
                    + ". Change the model ids in the config profile, or the key's model group."
                )
            result["ok"] = not result["errors"]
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
        if "openai_key" in result:
            key = result["openai_key"]
            print(f"\nAPI BASE: {key.get('base_url', '?')} (from {key.get('base_url_source', '?')})")
            print(f"KEY {'OK' if key['ok'] else 'FAILED'}: ...{key.get('ends_with') or '????'} "
                  f"from {key.get('source', 'nowhere')}"
                  + ("" if key["ok"] else f" -> {key.get('error')} {key.get('detail', '')}".rstrip()))
            for role, state in key.get("models", {}).items():
                print(f"MODEL {role}: {configured_models(config)[role]} {state}")
        return 0 if result["ok"] else 1
    if args.command == "paid":
        from dotenv import load_dotenv

        from .config import paid_api_paused

        load_dotenv(ROOT / ".env", override=False)
        flag = ROOT / "outputs/paid-api-paused.flag"
        if args.state == "on":
            flag.unlink(missing_ok=True)
        elif args.state == "off":
            flag.parent.mkdir(parents=True, exist_ok=True)
            flag.touch()
        env_pause = os.getenv("FIREFLY_PAID_API_PAUSED", "").lower() in {"1", "true"}
        print(f"Paid API requests: {'PAUSED' if paid_api_paused() else 'ENABLED'}"
              + (" (FIREFLY_PAID_API_PAUSED is set in the environment/.env)" if env_pause else ""))
        return 0
    if args.command == "run":
        from .pipeline import run_batch
        from .preflight import preflight

        paths = []
        for path in args.photos:
            paths.extend(
                sorted(f for f in path.iterdir() if f.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})
            ) if path.is_dir() else paths.append(path)
        config = load_config(args.config)
        if args.topic:
            config["story_topic"] = args.topic
        log = RunLog(args.output)
        log(f"Firefly run: {len(paths)} photo(s), config {args.config}, output {args.output}")
        if config["mode"] == "live":
            log(f"API base: {_api_base()}")  # Effective endpoint for debugging; the key is never logged.
        # Check keys, packages and the pause flag before any paid request.
        check = preflight(config)
        if not check["ok"]:
            for error in check["errors"]:
                log(f"PREFLIGHT ERROR: {error}")
            log("Nothing was generated. Fix the items above, then run the same command again.")
            return 1
        order = {p.name: i for i, p in enumerate(paths, 1)}
        result = run_batch(paths, args.output, config, args.stop_after, log.progress(order, len(paths)), log)
        for photo in result["photos"]:
            flags = ", ".join(photo.get("bonus_failures") or {}) or "none"
            log(
                f"RESULT {photo['input_name']}: {photo['status']}"
                + (f" at {photo.get('step')}: {photo.get('error')}" if photo["status"] == "failed" else "")
                + (f" (flags: {flags})" if photo["status"] == "complete" else "")
                + (f" [try {photo['tries']}; earlier stop at " + ", ".join(f["step"] for f in photo["earlier_failures"]) + "]"
                   if photo.get("tries") else "")
            )
        log(
            f"DONE completed={result['completed']} failed={result['failed']} unknown={result['unknown']} "
            f"interrupted={result['interrupted']} - see batch-summary.json and each photo's events.jsonl"
        )
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 2 if result["failed"] or result["interrupted"] else 0
    if args.command == "character":
        from .character_grid import generate_pairs, parse_pairs
        from .config import world
        from .preflight import preflight

        config = load_config(args.config)
        pairs = parse_pairs(args.pairs, args.all, world())
        check = preflight(config)
        if not check["ok"]:
            print("\n".join(f"PREFLIGHT ERROR: {e}" for e in check["errors"]))
            return 1
        repairs = config.get("max_character_repairs", 1)
        high = len(pairs) * (repairs + 1) * config["image"]["reserve_per_call_usd"]
        print(f"{len(pairs)} pair(s): up to {len(pairs) * (repairs + 1)} image requests, reserve <= ${high:.2f}")
        if not args.yes and input("Continue with paid requests? [y/N] ").strip().lower() != "y":
            return 1
        summary = generate_pairs(pairs, args.output, config)
        print(json.dumps({k: v for k, v in summary.items() if k != "rows"}, ensure_ascii=False, indent=2))
        print(f"Contact sheet: {args.output / 'grid.png'}")
        return 0 if summary["review_passed"] == summary["pairs"] else 2
    if args.command == "budget":
        from .config import budget_path

        config = load_config(args.config)
        ledger = budget_path(config, ROOT / "outputs")
        if not ledger.exists():
            print(f"No ledger yet at {ledger}")
            return 0
        entries = json.loads(ledger.read_text(encoding="utf-8")).get("entries", [])
        used = sum(e["charged_usd"] for e in entries)
        print(f"{ledger}: {len(entries)} calls, estimated ${used:.2f} (no application ceiling; provider billing is authoritative)")
        if args.archive:
            stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
            target = ledger.with_name(f"{ledger.stem}-{stamp}{ledger.suffix}")
            ledger.rename(target)
            print(f"Archived to {target}; the next paid request starts a new estimate.")
        return 0
    if args.command == "serve":
        import uvicorn

        from .server import create_app

        uvicorn.run(create_app(load_config(args.config), args.output), host=args.host, port=args.port)
        return 0
    if args.command == "evaluate":
        from .evaluation import evaluate

        config = load_config(args.config)  # Loads .env first, so the logged base is the effective one.
        print(f"API base: {_api_base()}", file=sys.stderr, flush=True)
        print(json.dumps(evaluate(args.manifest, args.output, config), ensure_ascii=False, indent=2))
        return 0


def _api_base() -> str:
    from .config import openai_base_url

    try:
        return openai_base_url()
    except RuntimeError as exc:
        return f"invalid ({exc})"


if __name__ == "__main__":
    sys.exit(main())
