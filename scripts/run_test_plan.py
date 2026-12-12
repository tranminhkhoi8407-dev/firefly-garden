"""Paid end-to-end test plan with gates: each stage runs only if the previous ones passed.

    python scripts/run_test_plan.py --stages 0 1 2 4      # checks, gateway smoke, Part A, one book (lite)
    python scripts/run_test_plan.py --stages 5 6          # after review: 3-photo batch, Part B portraits

Stages (costs for a ShopAIKey key with config/models/shopaikey.json; ~1.2x OpenAI list, images per call)
  0  free checks: pytest, doctor --check-key (web + lite); archives an old spending estimate
  1  gateway smoke: one text, photo-reading, speech and two image calls (square + wide)   ~$0.6
  2  Part A evaluation with the web profile (local YOLO + photo review) on data/photos   ~$0.2
  4  one 2.5D book for the rabbit photo: character, poses, 2-character story, 4 languages,
     EN/VI audio (lite profile by default: no 8 scene paintings)                         ~$1.4-2.3
  5  one command, three photos (cat, dog, horse=unknown), stopped after the character:
     batch handling, unknown rejection and resumable checkpoints                         ~$0.6-1.0
  6  three species/colour portraits without a photo (Part B prompting check)            ~$0.8

The pause flag is lifted only while the plan runs and is always restored. Every stage writes its
console output to outputs/test-plan/<stage>.log; outputs/test-plan/report.json and report.md
summarise status, measured checks and the application's cost estimate per stage (the provider
dashboard remains the billing authority).
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PY = sys.executable
OUT = ROOT / "outputs/test-plan"
FLAG = ROOT / "outputs/paid-api-paused.flag"
LEDGER = ROOT / "outputs/budget-ledger.json"
REPORT = OUT / "report.json"


def spent() -> float:
    if not LEDGER.exists():
        return 0.0
    return sum(e["charged_usd"] for e in json.loads(LEDGER.read_text(encoding="utf-8")).get("entries", []))


def run(name: str, *args: str, timeout: int = 7200) -> tuple[int, str]:
    OUT.mkdir(parents=True, exist_ok=True)
    log = OUT / f"{name}.log"
    print(f"\n=== {name}: {' '.join(args)}", flush=True)
    with log.open("a", encoding="utf-8") as f:
        f.write(f"\n=== {datetime.now().isoformat(timespec='seconds')} {' '.join(args)}\n")
        # UTF-8 everywhere: Vietnamese output must not crash a Windows console pipe.
        # FIREFLY_PAID_API_PAUSED=0 also outranks a pause line in .env (load_dotenv never overrides).
        env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1", "FIREFLY_PAID_API_PAUSED": "0"}
        proc = subprocess.Popen(
            [PY, *args], cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
            encoding="utf-8", errors="replace", env=env,
        )
        lines = []
        assert proc.stdout
        for line in proc.stdout:
            print(line, end="", flush=True)
            f.write(line)
            lines.append(line)
        code = proc.wait(timeout=timeout)
    return code, "".join(lines)


def stage0(args) -> dict:
    result = {}
    if not args.skip_tests:
        code, out = run("0-pytest", "-m", "pytest", "-q")
        result["pytest"] = out.strip().splitlines()[-1] if out.strip() else ""
        if code:
            return {**result, "ok": False, "why": "pytest failed; see 0-pytest.log (or pass --skip-tests)"}
    if spent() > 0.5:
        run("0-budget", "-m", "firefly", "budget", "--archive")
        result["ledger"] = "previous estimate archived"
    for profile in ["config/web.json", "config/submission-lite.json"]:
        # --check-key: a free request proves the key works before any paid stage (cached audio does not).
        code, out = run("0-doctor", "-m", "firefly", "doctor", "--config", profile, "--check-key")
        result[f"doctor {profile}"] = "ok" if code == 0 else out[-600:]
        if code:
            return {**result, "ok": False, "why": f"doctor failed for {profile}"}
    return {**result, "ok": True}


def stage1(args) -> dict:
    code, _ = run("1-smoke", "scripts/smoke_gateway.py", "--yes", "--wide")
    report_file = ROOT / "outputs/smoke/report.json"
    report = json.loads(report_file.read_text(encoding="utf-8")) if report_file.exists() else {}
    rows = [{k: r.get(k) for k in ["step", "ok", "error", "provider_message"] if r.get(k) is not None}
            for r in report.get("rows", [])]
    return {"ok": code == 0 and bool(rows), "models": report.get("models"), "rows": rows}


def stage2(args) -> dict:
    events = ROOT / "outputs/eval-web/events.jsonl"
    if events.exists():  # Fresh events per run, so the 401 check below reads only this run.
        events.unlink()
    out_dir = ROOT / "outputs/eval-web"
    code, _ = run("2-evaluate", "-m", "firefly", "evaluate", "--config", "config/web.json", "--output", str(out_dir))
    if code or not (out_dir / "metrics.json").exists():
        return {"ok": False, "why": "evaluation did not finish"}
    m = json.loads((out_dir / "metrics.json").read_text(encoding="utf-8"))
    statuses = sorted({str(json.loads(line).get("status")) for line in events.open(encoding="utf-8")
                       if '"http"' in line} - {"None", "200"}) if events.exists() else []
    if m["api_errors"]:
        return {"ok": False, "why": f"{m['api_errors']} API error(s), HTTP {statuses or '?'}; "
                "401 = invalid key (run: python -m firefly doctor --check-key)"}
    pick = {k: m[k] for k in ["species_known", "color_all_known", "unknown_rejection", "joint_known", "api_errors"]}
    misses = [
        f"{r['file']}: {r['expected_species']}/{r['expected_color']} -> "
        f"{(r['prediction'] or {}).get('species')}/{(r['prediction'] or {}).get('color')}"
        for r in m["rows"]
        if not r["prediction"]
        or r["prediction"]["species"] != r["expected_species"]
        or (r["expected_species"] != "unknown" and r["prediction"]["color"] != r["expected_color"])
    ]
    ok = (m["species_known"]["correct"] >= m["species_known"]["total"] - 1
          and m["unknown_rejection"]["correct"] == m["unknown_rejection"]["total"])
    return {"ok": ok, **pick, "misses": misses}


def book_stage(name: str, species: list[str], args) -> dict:
    cmd = ["scripts/rebuild_library.py", "--species", *species, "--yes", "--max-cost", str(args.max_cost)]
    if args.profile != "full":
        cmd += ["--profile", args.profile]
    code, out = run(name, *cmd)
    summary_file = ROOT / "outputs/library-rebuild/batch-summary.json"
    summary = json.loads(summary_file.read_text(encoding="utf-8")) if summary_file.exists() else {}
    books = [
        {"photo": p["input_name"], "status": p["status"], "step": p.get("step"),
         "error": p.get("error"), "flags": p.get("bonus_failures", {}), "id": p.get("id")}
        for p in summary.get("photos", [])
    ]
    ok = code == 0 and books and all(b["status"] == "complete" for b in books)
    return {"ok": bool(ok), "books": books}


def stage4(args) -> dict:
    return book_stage("4-rabbit", ["rabbit"], args)


def stage5(args) -> dict:
    out_dir = ROOT / "outputs/batch-demo"
    photos = [str(ROOT / "data/photos" / name) for name in ["cat-orange.jpg", "dog-brown.jpg", "unknown-horse.jpg"]]
    code, _ = run("5-batch", "-m", "firefly", "run", *photos, "--config", "config/submission-lite.json",
                  "--output", str(out_dir), "--stop-after", "character")
    summary_file = out_dir / "batch-summary.json"
    summary = json.loads(summary_file.read_text(encoding="utf-8")) if summary_file.exists() else {}
    rows = [{"photo": p["input_name"], "status": p["status"], "step": p.get("step"), "error": p.get("error")}
            for p in summary.get("photos", [])]
    expected = {"cat-orange.jpg": "interrupted", "dog-brown.jpg": "interrupted", "unknown-horse.jpg": "skipped_unknown"}
    ok = {r["photo"]: r["status"] for r in rows} == expected
    return {"ok": ok, "photos": rows, "resume": "run the same command without --stop-after to finish the books"}


def stage6(args) -> dict:
    pairs = ["duck:black", "turtle:white", "cat:yellow"]
    code, _ = run("6-characters", "-m", "firefly", "character", *pairs, "--yes", "--output",
                  str(ROOT / "outputs/characters"))
    summary_file = ROOT / "outputs/characters/summary.json"
    summary = json.loads(summary_file.read_text(encoding="utf-8")) if summary_file.exists() else {}
    return {"ok": bool(summary), "review_passed": summary.get("review_passed"), "pairs": summary.get("pairs"),
            "rows": [{k: r.get(k) for k in ["pair", "review_passed", "error"]} for r in summary.get("rows", [])]}


STAGES = {0: stage0, 1: stage1, 2: stage2, 4: stage4, 5: stage5, 6: stage6}


def write_report(report: dict) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    lines = [f"# Test plan report ({report['updated']})", ""]
    for key, row in sorted(report["stages"].items(), key=lambda kv: int(kv[0])):
        mark = "PASS" if row.get("ok") else "FAIL"
        lines.append(f"## Stage {key}: {mark}  (estimated ${row.get('estimated_usd', 0):.3f}, "
                     f"{row.get('seconds', 0):.0f}s)")
        for k, v in row.items():
            if k not in {"ok", "estimated_usd", "seconds"}:
                lines.append(f"- {k}: {json.dumps(v, ensure_ascii=False)}")
        lines.append("")
    (OUT / "report.md").write_text("\n".join(lines), encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--stages", nargs="+", type=int, required=True, choices=sorted(STAGES))
    parser.add_argument("--profile", choices=["full", "lite"], default="lite",
                        help="Book profile for stage 4 (full adds 8 scene paintings: ~$1.7 more per book)")
    parser.add_argument("--max-cost", type=float, default=4.5, help="Application ceiling for the book stages")
    parser.add_argument("--skip-tests", action="store_true")
    args = parser.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    report = json.loads(REPORT.read_text(encoding="utf-8")) if REPORT.exists() else {"stages": {}}
    # Lifted for the whole run (doctor also reports the pause as an error) and always restored.
    had_flag = FLAG.exists()
    if had_flag:
        FLAG.unlink()
    try:
        for number in sorted(args.stages):
            before, start = spent(), time.monotonic()
            try:
                row = STAGES[number](args)
            except Exception as exc:  # A crash is a failed gate, not a silent pass.
                row = {"ok": False, "why": f"{type(exc).__name__}: {exc}"}
            row["estimated_usd"] = round(max(0.0, spent() - before), 4)
            row["seconds"] = round(time.monotonic() - start, 1)
            report["stages"][str(number)] = row
            report["updated"] = datetime.now().isoformat(timespec="seconds")
            report["estimated_total_usd"] = round(spent(), 4)
            write_report(report)
            print(f"\n>>> Stage {number}: {'PASS' if row['ok'] else 'FAIL'} "
                  f"(estimated ${row['estimated_usd']:.3f})", flush=True)
            if not row["ok"]:
                print(">>> Stopped here; later stages were not run. See outputs/test-plan/report.md", flush=True)
                return 1
    finally:
        if had_flag:
            FLAG.touch()  # Restore the pause so nothing spends credit by accident.
    print("\n>>> All requested stages passed. Report: outputs/test-plan/report.md", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
