"""Deliver optimized R3 copies; preserve approved masters and runtime outputs."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "frontend/public/art/r2"
OUT = ROOT / "frontend/public/art/r3"
OUT.mkdir(parents=True, exist_ok=True)
records = {}


def deliver(image, name, width, origin):
    im = image.copy().convert("RGBA")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.Resampling.LANCZOS)
    path = OUT / f"{name}.webp"
    im.save(path, "WEBP", quality=92, method=6, exact=True, alpha_quality=100)
    records[path.name] = {
        "source": origin,
        "width": im.width,
        "height": im.height,
        "bytes": path.stat().st_size,
        "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
    }


for name in (
    [f"{c}-{i}" for c in ["bobo", "pip"] for i in range(1, 9)]
    + [f"pip-action-{i}" for i in range(1, 5)]
    + ["bobo-support-1", "ribbon", "bell"]
):
    source = SOURCE / f"{name}.png"
    image = Image.open(source)
    deliver(image, name, 512, source.relative_to(ROOT).as_posix())
    deliver(image, name + "-320", 320, source.relative_to(ROOT).as_posix())

for name in ["forest", "terrain", "foreground"]:
    image = Image.open(SOURCE / f"{name}.png")
    for width in [768, 1280]:
        deliver(image, f"{name}-{width}", width, f"frontend/public/art/r2/{name}.png")
image = Image.open(SOURCE / "terrain-portrait.png")
for width in [480, 768]:
    deliver(image, f"terrain-portrait-{width}", width, "frontend/public/art/r2/terrain-portrait.png")

sheet_path = ROOT / "docs/r3/raw/garden-friends.png"
sheet = Image.open(sheet_path).convert("RGBA")
for col, name in enumerate(["mimi", "nori", "lulu", "tilo"]):
    cells = []
    for row in range(2):
        cell = sheet.crop(
            (
                round(col * sheet.width / 4),
                round(row * sheet.height / 2),
                round((col + 1) * sheet.width / 4),
                round((row + 1) * sheet.height / 2),
            )
        )
        box = cell.getchannel("A").point(lambda a: 255 if a > 16 else 0).getbbox()
        cells.append(cell.crop(box))
    scale = min(440 / max(im.height for im in cells), 472 / max(im.width for im in cells))
    for index, im in enumerate(cells, start=1):
        canvas = Image.new("RGBA", (512, 512))
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.Resampling.LANCZOS)
        canvas.alpha_composite(im, ((512 - im.width) // 2, 480 - im.height))
        for width in [320, 512]:
            deliver(
                canvas,
                f"{name}-{index}" + ("-320" if width == 320 else ""),
                width,
                f"docs/r3/raw/garden-friends.png col{col + 1} row{index}; shared scale{scale}; anchor256,480",
            )


def total(names):
    return sum(records[n + ".webp"]["bytes"] for n in names)


shared = ["forest-1280", "terrain-1280", "foreground-1280"]
report = {
    "tool": "Pillow WebP encoding; no generative API",
    "quality": 92,
    "alpha_quality": 100,
    "originals_preserved": True,
    "assets": records,
    "page4": {
        "png_before_bytes": 6107917,
        "webp_after_bytes": total(shared + ["bobo-5", "pip-5", "ribbon", "bell"]),
    },
    "page6": {
        "png_before_bytes": 5714968,
        "webp_static_bytes": total(shared + ["bobo-support-1", "pip-action-4"]),
        "webp_all_frames_bytes": total(
            shared + ["bobo-support-1"] + [f"pip-action-{i}" for i in range(1, 5)]
        ),
    },
}
(ROOT / "docs/r3/asset-optimization.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
(OUT / "manifest.json").write_text(
    json.dumps({"usage": "authored presentation assets, not runtime AI outputs", **report}, indent=2) + "\n",
    encoding="utf-8",
)
print(json.dumps({k: v for k, v in report.items() if k in ["page4", "page6"]}, indent=2))
