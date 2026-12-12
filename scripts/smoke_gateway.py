"""One small paid call per capability, to prove a gateway works before a whole book is generated.

    python scripts/smoke_gateway.py            # shows the plan and estimate, asks before spending
    python scripts/smoke_gateway.py --yes      # runs: text JSON, photo reading, speech, photo-reference image
    python scripts/smoke_gateway.py --wide     # also the wide 1536x1024 image size used for poses/scenes
    python scripts/smoke_gateway.py --only speech --yes --speech-models openai:tts-1-hd openai:gpt-4o-mini-tts \
        google:gemini-3.8-flash-tts            # which speech routes/models work (refusals cost nothing)

It first repeats the free key check (GET /models) and stops if the key fails or a configured model is not
served. The pause switch is lifted only while it runs and is always restored. Results, the speech file and
the image go to outputs/smoke/ (report.json lists status, HTTP errors and the estimated cost per step).
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path

from pydantic import Field

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from firefly.audio import VoiceProvider  # noqa: E402
from firefly.config import budget_path, load_config, openai_base_url  # noqa: E402
from firefly.models import Appearance, StrictModel  # noqa: E402
from firefly.preflight import check_openai_key  # noqa: E402
from firefly.providers import ImageProvider, TextProvider  # noqa: E402
from firefly.storage import Budget, EventLog  # noqa: E402

OUT = ROOT / "outputs/smoke"
PHOTO = ROOT / "data/photos/rabbit-white.jpg"
FLAG = ROOT / "outputs/paid-api-paused.flag"


class Greeting(StrictModel):
    english: str = Field(description="A one-sentence greeting for a 6-year-old")
    vietnamese: str = Field(description="The same greeting in natural Vietnamese")


def spent(budget_file: Path) -> float:
    if not budget_file.exists():
        return 0.0
    return sum(e["charged_usd"] for e in json.loads(budget_file.read_text(encoding="utf-8")).get("entries", []))


def last_error_detail(events: Path) -> str:
    if not events.exists():
        return ""
    details = [json.loads(line) for line in events.read_text(encoding="utf-8").splitlines() if "error_detail" in line]
    return details[-1].get("message", "") if details else ""


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--config", type=Path, default=ROOT / "config/submission-lite.json")
    parser.add_argument("--yes", action="store_true", help="Run without asking")
    parser.add_argument("--wide", action="store_true", help="Also test the 1536x1024 image size")
    parser.add_argument("--only", nargs="+", choices=["text", "vision", "speech", "image"],
                        help="Run only these capabilities")
    parser.add_argument("--speech-models", nargs="+",
                        help="Speech models to try in turn: model (/v1/audio/speech) or route:model (gateway /tts)")
    args = parser.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    config = load_config(args.config)
    config["text"]["max_output_tokens"] = 1200  # Small calls: a smaller reservation, same model and API.
    print(f"API base: {openai_base_url()}   model file: {config.get('model_overlay', 'none (profile defaults)')}")
    print(f"text={config['text']['model']}  image={config['image']['model']}  "
          f"voice={config['voice']['provider']}:{config['voice']['model']}")

    print("Checking the key with the gateway (free GET /models; can take up to 45 s when it is busy)...", flush=True)
    key = check_openai_key(config, timeout=45)
    if not key["ok"] or key.get("missing_models") or key.get("warning"):
        print("STOP (no paid request): " + json.dumps(
            {k: key.get(k) for k in ["error", "detail", "warning", "missing_models", "similar_models"] if key.get(k)},
            ensure_ascii=False))
        return 1
    print(f"Key OK (...{key['ends_with']}); all configured models are served by this gateway.")

    wanted = set(args.only or ["text", "vision", "speech", "image"])
    speech_models = args.speech_models or [config["voice"]["model"]]
    image_price = config["image"].get("usd_per_image", config["image"]["reserve_per_call_usd"])
    images = (2 if args.wide else 1) if "image" in wanted else 0
    estimate = 0.003 * len(wanted & {"text", "vision"}) + 0.003 * len(speech_models) * ("speech" in wanted)
    estimate += image_price * images
    print(f"Plan: {', '.join(sorted(wanted))}; speech models {speech_models}; {images} image edit(s). "
          f"Estimated ${estimate:.2f} (refused requests cost nothing).")
    if not args.yes and input("Run these paid calls? [y/N] ").strip().lower() != "y":
        print("Nothing was sent.")
        return 0

    OUT.mkdir(parents=True, exist_ok=True)
    events = OUT / "events.jsonl"
    events.unlink(missing_ok=True)
    log = EventLog(events, "smoke")
    ledger = budget_path(config, OUT)
    budget = Budget(ledger, config["max_cost_usd"])
    had_flag, old_env = FLAG.exists(), os.environ.get("FIREFLY_PAID_API_PAUSED")
    FLAG.unlink(missing_ok=True)
    os.environ["FIREFLY_PAID_API_PAUSED"] = "0"

    def step(name: str, action):
        print(f"... {name}", flush=True)  # Visible progress while the gateway works.
        before, start = spent(ledger), time.monotonic()
        row = {"step": name}
        try:
            row.update(ok=True, **(action() or {}))
        except Exception as exc:  # Every failure is reported with its type; the key is never in these.
            row.update(ok=False, error=f"{type(exc).__name__}: {exc}", provider_message=last_error_detail(events))
        row.update(seconds=round(time.monotonic() - start, 1), estimated_usd=round(spent(ledger) - before, 4))
        mark = "PASS" if row["ok"] else "FAIL"
        extra = row.get("error", "") + (f" | provider: {row['provider_message']}" if row.get("provider_message") else "")
        print(f"[{mark}] {name} ({row['seconds']}s, ~${row['estimated_usd']:.3f}) {extra}".rstrip(), flush=True)
        return row

    rows = []
    try:
        text = TextProvider(config, log, budget)
        if "text" in wanted:
            rows.append(step("text_json", lambda: {"result": text.generate(
                "Write one warm greeting for a 6-year-old who loves a garden, then the same in Vietnamese.",
                Greeting, "smoke_text").model_dump()}))

        def vision():
            seen = text.generate("Describe the single animal in IMAGE 1 using the schema.", Appearance,
                                 "smoke_vision", [PHOTO])
            if seen.species != "rabbit":
                raise ValueError(f"expected rabbit, got {seen.species}")
            return {"result": seen.model_dump()}

        if "vision" in wanted:
            rows.append(step("vision_photo", vision))

        def speech(spec: str):
            """spec = model, or route:model (gateway /tts routes), e.g. google:gemini-3.8-flash-tts."""
            def run():
                cfg = json.loads(json.dumps(config))
                route, _, model = spec.rpartition(":")
                cfg["voice"]["model"] = model
                if route:
                    cfg["voice"].update(provider="gateway_tts", route=route)
                elif model.startswith("tts-1") and cfg["voice"]["provider"] == "openai_tts":
                    cfg["voice"]["instructions"] = False  # Classic models take no instructions.
                target = OUT / f"speech-vi-{spec.replace(':', '-')}.wav"
                meta = VoiceProvider(cfg, log, budget).synthesize(
                    "Chào bé! Mình là Đom Đóm. Hôm nay mình cùng đi dạo khu vườn nhé.", "vi",
                    cfg["voice"]["voices"]["vi"], target)
                return {"file": str(target.relative_to(ROOT)), "duration": meta.get("duration"),
                        "voice": meta["voice"], "model": model, "route": route or "v1"}

            return run

        if "speech" in wanted:
            for model in speech_models:
                rows.append(step(f"speech_vi[{model}]", speech(model)))

        def image(size: str, name: str):
            def run():
                cfg = json.loads(json.dumps(config))
                cfg["image"]["size"] = size
                target = OUT / name
                ImageProvider(cfg, log, budget).generate(
                    "Soft 2.5D storybook character of the white rabbit in the reference photo, full body, "
                    "plain light background, friendly for young children.", target, PHOTO)
                return {"file": str(target.relative_to(ROOT)), "size": size}

            return run

        if "image" in wanted:
            rows.append(step("image_edit_square", image(config["image"]["size"], "character-square.png")))
        if "image" in wanted and args.wide:
            rows.append(step("image_edit_wide", image("1536x1024", "character-wide.png")))
    finally:
        if had_flag:
            FLAG.touch()
        if old_env is None:
            os.environ.pop("FIREFLY_PAID_API_PAUSED", None)
        else:
            os.environ["FIREFLY_PAID_API_PAUSED"] = old_env

    report = {"base_url": openai_base_url(), "models": {r: config[r]["model"] for r in ["text", "image", "voice"]},
              "rows": rows, "estimated_total_usd": round(sum(r["estimated_usd"] for r in rows), 4)}
    (OUT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    passed = all(r["ok"] for r in rows)
    print(f"\n{'ALL PASSED' if passed else 'SOME STEPS FAILED'}; estimated ${report['estimated_total_usd']:.3f}. "
          "Files and report: outputs/smoke/")
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
