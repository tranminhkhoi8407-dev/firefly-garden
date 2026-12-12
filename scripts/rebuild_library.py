"""Regenerate the bookshelf's live books with the current photo-faithful 2.5D pipeline.

One command, after adding API credit:

    python scripts/rebuild_library.py --dry-run              # estimate only, no request
    python scripts/rebuild_library.py                        # rabbit, cat, dog (full 2.5D scenes)
    python scripts/rebuild_library.py --species rabbit cat dog duck turtle --profile lite

Each animal gets its own story topic (Mimi: courage, Nori: curiosity, Bobo: kindness, Lulu:
creativity, Tilo: perseverance), so the books have different supporting friends and routes.
Older books for the same photo are moved to samples/archive/ (kept, never deleted) before the new
book is exported into samples/live/, which is what the web bookshelf reads.
"""

from __future__ import annotations

import argparse
import json
import shutil
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from firefly.art import direction  # noqa: E402
from firefly.cli import RunLog  # noqa: E402
from firefly.config import load_config  # noqa: E402
from firefly.pipeline import run_batch  # noqa: E402
from firefly.preflight import preflight  # noqa: E402

PHOTOS = {
    "rabbit": "rabbit-white.jpg",
    "cat": "cat-orange.jpg",
    "dog": "dog-brown.jpg",
    "duck": "duck-yellow.jpg",
    "turtle": "turtle-brown.jpg",
}
PROFILES = {"full": ROOT / "config/web.json", "lite": ROOT / "config/submission-lite.json"}
# Calls per book measured from this project's ledger (low, high incl. repairs). Unit prices come from the
# active config (a gateway's per-image list price when FIREFLY_MODELS sets usd_per_image). The provider
# dashboard remains the billing authority.
CALLS = {"full": {"image": (11, 16), "text": (24, 36), "speech": (16, 24)},
         "lite": {"image": (4, 7), "text": (24, 36), "speech": (16, 24)}}


def book_estimate(config: dict, profile: str) -> tuple[float, float]:
    text = config["text"]

    def blend(inp: float, out: float) -> float:
        return inp * 0.6 + out * 0.4

    main = blend(text["input_per_million"], text["output_per_million"])
    # Checks (reviews, back-translation, identity) are about 45% of text calls when a checker model is set.
    checks = blend(text.get("review_input_per_million", text["input_per_million"]),
                   text.get("review_output_per_million", text["output_per_million"]))
    share = 0.45 if text.get("review_model") else 0.0
    # About $0.009 per text call at the reference prices ($0.75 in / $4.5 out per million tokens).
    text_call = 0.009 * ((1 - share) * main + share * checks) / blend(0.75, 4.5)
    image = config["image"].get("usd_per_image", 0.053)
    speech = config["voice"].get("usd_per_call_estimate", 0.004)
    calls = CALLS[profile]
    return tuple(calls["image"][i] * image + calls["text"][i] * text_call + calls["speech"][i] * speech
                 for i in (0, 1))


def stale_samples(live: Path, sha_prefixes: set[str]) -> list[tuple[Path, str]]:
    """Exported books of the same photos that were not made with the current art direction."""
    current = direction()["version"]
    found = []
    for folder in sorted(p for p in live.iterdir() if p.is_dir()) if live.exists() else []:
        result_file = folder / "result.json"
        if not result_file.exists():
            continue
        result = json.loads(result_file.read_text(encoding="utf-8"))
        meta_file = folder / "character-meta.json"
        art = json.loads(meta_file.read_text(encoding="utf-8")).get("art_version") if meta_file.exists() else None
        sha = str(result.get("input_sha256", ""))[:10]
        if sha in sha_prefixes and art != current:
            found.append((folder, sha))
    return found


def archive(folders: list[Path], log) -> None:
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    target_root = ROOT / "samples/archive"
    target_root.mkdir(parents=True, exist_ok=True)
    for folder in folders:
        target = target_root / f"{folder.name}-{stamp}"
        shutil.move(str(folder), str(target))
        log(f"Archived old book {folder.name} -> samples/archive/{target.name}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--species", nargs="+", choices=list(PHOTOS), default=["rabbit", "cat", "dog"])
    parser.add_argument(
        "--profile",
        choices=list(PROFILES),
        default="full",
        help="full: 2.5D portrait, pose sheet and eight 2.5D scene illustrations; lite: no scene images",
    )
    parser.add_argument("--output", type=Path, default=ROOT / "outputs/library-rebuild")
    parser.add_argument("--dry-run", action="store_true", help="Print the plan and estimate; no requests")
    parser.add_argument("--yes", action="store_true", help="Skip the paid-request confirmation")
    parser.add_argument("--no-export", action="store_true", help="Generate only; leave samples/live unchanged")
    parser.add_argument("--max-cost", type=float, help="Override the application ceiling (USD) for this run")
    args = parser.parse_args()

    from firefly.storage import digest

    photos = [ROOT / "data/photos" / PHOTOS[s] for s in args.species]
    config = load_config(PROFILES[args.profile])
    config["story_topic"] = "auto"
    if args.max_cost:
        config["max_cost_usd"] = args.max_cost
    low, high = (len(photos) * v for v in book_estimate(config, args.profile))
    log = RunLog(args.output)
    log(f"Rebuild {', '.join(args.species)} with profile '{args.profile}' ({PROFILES[args.profile].name})")
    from firefly.config import budget_path

    ledger = budget_path(config, args.output)
    used = (
        sum(e["charged_usd"] for e in json.loads(ledger.read_text(encoding="utf-8"))["entries"])
        if ledger.exists()
        else 0.0
    )
    remaining = config["max_cost_usd"] - used
    log(f"Estimated cost ${low:.2f}-${high:.2f} plus retries; ceiling ${config['max_cost_usd']:.2f}, "
        f"already estimated ${used:.2f}, remaining ${remaining:.2f}")
    if high > remaining:
        log("WARNING: the run can stop with BudgetExceeded. After topping up, archive the old estimate with "
            "`python -m firefly budget --archive` and/or pass --max-cost.")
    shas = {digest(p.read_bytes())[:10] for p in photos}
    old = stale_samples(ROOT / "samples/live", shas)
    if old:
        log("Will archive older-style books: " + ", ".join(f.name for f, _ in old))
    if args.dry_run:
        log("Dry run: nothing was requested or moved.")
        return 0
    check = preflight(config)
    if not check["ok"]:
        for error in check["errors"]:
            log(f"PREFLIGHT ERROR: {error}")
        return 1
    if not args.yes and input("Start paid generation? [y/N] ").strip().lower() != "y":
        return 1
    order = {p.name: i for i, p in enumerate(photos, 1)}
    summary = run_batch(photos, args.output, config, notify=log.progress(order, len(photos)))
    done = [p for p in summary["photos"] if p["status"] == "complete"]
    for photo in summary["photos"]:
        flags = ", ".join(photo.get("bonus_failures") or {}) or "none"
        log(f"RESULT {photo['input_name']}: {photo['status']} {photo.get('error', '')} (flags: {flags})")
    if args.no_export or not done:
        log("No export performed." if not done else "Generated only (--no-export).")
        return 0 if done else 2
    from scripts.export_live import export_book

    finished = {p["id"] for p in done}
    finished_shas = {p["input_sha256"][:10] for p in done}
    # Only replace an old book once its new version exists; failed animals keep their old book.
    archive([folder for folder, sha in old if sha in finished_shas and folder.exists()], log)
    for ident in sorted(finished):
        source = args.output / ident
        destination = ROOT / "samples/live" / ident
        if destination.exists():
            archive([destination], log)
        export_book(source, destination, json.loads((source / "result.json").read_text(encoding="utf-8")))
        log(f"Exported {ident} -> samples/live/{ident}")
    log(f"Done: {len(done)}/{len(photos)} books. Restart `npm run dev` and open the bookshelf.")
    return 0 if len(done) == len(photos) else 2


if __name__ == "__main__":
    sys.exit(main())
