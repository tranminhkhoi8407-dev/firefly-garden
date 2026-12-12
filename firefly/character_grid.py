"""Part B check: portraits for requested species/colour pairs without a source photo.

Each pair gets its own folder with the prompt, image parameters and the visual review. A pair whose
review fails is reported, not hidden; the batch continues with the next pair.
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

from .character_generation import create_character
from .config import budget_path, world
from .models import Scan
from .providers import ImageProvider, ProviderError, TextProvider
from .storage import Budget, EventLog, now, write_json


def parse_pairs(values: list[str], all_pairs: bool, data: dict) -> list[tuple[str, str]]:
    if all_pairs:
        return [(s, c) for s in data["species"] for c in data["colors"]]
    pairs = []
    for value in values:
        species, _, color = value.partition(":")
        if species not in data["species"] or color not in data["colors"]:
            raise ValueError(
                f"Invalid pair {value!r}; use species:color with species in {data['species']} "
                f"and color in {data['colors']}"
            )
        pairs.append((species, color))
    if not pairs:
        raise ValueError("Give at least one species:color pair, or --all")
    return pairs


def generate_pairs(pairs: list[tuple[str, str]], output: Path, config: dict, progress=print) -> dict:
    data = world()
    output.mkdir(parents=True, exist_ok=True)
    budget = Budget(budget_path(config, output), config["max_cost_usd"])
    rows = []
    for index, (species, color) in enumerate(pairs, 1):
        label = f"{species}-{color}"
        folder = output / label
        folder.mkdir(parents=True, exist_ok=True)
        log = EventLog(output / "events.jsonl", label)
        stock = next(c for c in data["characters"] if c["role"] == "main" and c["species"] == species)
        # Without a photo the requested pair is the whole identity: no stock accessories.
        main = {**stock, "visual": f"{color} {species}; no clothing, badges, bags or other accessories"}
        scan = Scan(
            species=species,
            color=color,
            confidence=1.0,
            reason="Requested species/colour pair (no photo); not a recognition result",
            ambiguous_color=False,
            bbox=[],
        )
        progress(f"[{index}/{len(pairs)}] {label}: generating")
        row = {"pair": label, "species": species, "color": color, "folder": label}
        try:
            with log.span("character_pair"):
                create_character(
                    scan,
                    main,
                    ImageProvider(config, log, budget),
                    TextProvider(config, log, budget),
                    folder,
                    config,
                )
            row["review_passed"] = True
        except (ValueError, ProviderError) as exc:
            row["review_passed"] = False
            row["error"] = str(exc)
        row["image"] = f"{label}/character.png" if (folder / "character.png").exists() else None
        progress(f"[{index}/{len(pairs)}] {label}: {'passed' if row['review_passed'] else 'FLAGGED'}")
        rows.append(row)
    summary = {
        "finished_at": now(),
        "pairs": len(rows),
        "review_passed": sum(r["review_passed"] for r in rows),
        "rows": rows,
        "budget": budget.summary(),
        "note": "Review verdicts come from the configured vision model; inspect grid.png yourself.",
    }
    write_json(output / "summary.json", summary)
    contact_sheet(rows, output)
    return summary


def contact_sheet(rows: list[dict], output: Path, cell: int = 256) -> Path | None:
    shown = [r for r in rows if r.get("image")]
    if not shown:
        return None
    columns = min(5, len(shown))
    lines = (len(shown) + columns - 1) // columns
    sheet = Image.new("RGB", (columns * cell, lines * (cell + 28)), "white")
    draw = ImageDraw.Draw(sheet)
    for i, row in enumerate(shown):
        with Image.open(output / row["image"]) as src:
            thumb = ImageOps.contain(src.convert("RGB"), (cell, cell))
        x, y = (i % columns) * cell, (i // columns) * (cell + 28)
        sheet.paste(thumb, (x + (cell - thumb.width) // 2, y))
        mark = "ok" if row["review_passed"] else "FLAGGED"
        draw.text((x + 6, y + cell + 6), f"{row['pair']} ({mark})", fill="black")
    target = output / "grid.png"
    sheet.save(target)
    return target
