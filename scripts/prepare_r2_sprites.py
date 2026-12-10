"""Normalize the explicitly authored R2 benchmark, never runtime AI evidence.

Uses Sprite Pipeline's shared-scale / bottom-center recipe with Lanczos for
non-pixel art. No semantic artwork is drawn or retouched. Raw outputs retained.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, PngImagePlugin

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "docs/r2/raw"
OUT = ROOT / "frontend/public/art/r2"
OUT.mkdir(parents=True, exist_ok=True)
evidence = {}


def raw_path(name):
    corrected = RAW / f"{name}-clay.png"
    return corrected if corrected.exists() else RAW / f"{name}.png"


def save(im, path, origin):
    info = PngImagePlugin.PngInfo()
    info.add_text("Source", origin)
    info.add_text("Usage", "Authored R2 development benchmark; not runtime rubric evidence")
    im.save(path, pnginfo=info, optimize=True)


def cells(name, columns, rows):
    im = Image.open(raw_path(name)).convert("RGBA")
    result = []
    boxes = []
    for row in range(rows):
        for col in range(columns):
            cell = im.crop(
                (
                    round(col * im.width / columns),
                    round(row * im.height / rows),
                    round((col + 1) * im.width / columns),
                    round((row + 1) * im.height / rows),
                )
            )
            box = cell.getchannel("A").point(lambda a: 255 if a > 16 else 0).getbbox()
            if box is None:
                raise ValueError(f"Empty {name} cell")
            boxes.append(box)
            result.append(cell.crop(box))
    return result, boxes


def normalize(name, columns, rows, prefix, subset=None, target=440):
    images, boxes = cells(name, columns, rows)
    if subset is not None:
        images = [images[i] for i in subset]
        boxes = [boxes[i] for i in subset]
    scale = min(target / max(x.height for x in images), 472 / max(x.width for x in images))
    frames = []
    for i, im in enumerate(images):
        canvas = Image.new("RGBA", (512, 512))
        scaled = im.resize((round(im.width * scale), round(im.height * scale)), Image.Resampling.LANCZOS)
        canvas.alpha_composite(scaled, ((512 - scaled.width) // 2, 480 - scaled.height))
        path = OUT / f"{prefix}-{i + 1}.png"
        save(
            canvas,
            path,
            f"docs/r2/raw/{raw_path(name).name} cell {i + 1}; shared scale {scale}; anchor (256,480)",
        )
        frames.append(canvas)
    sheet = Image.new("RGBA", (512 * len(frames), 512))
    for i, frame in enumerate(frames):
        sheet.alpha_composite(frame, (512 * i, 0))
    save(sheet, OUT / f"{prefix}-strip.png", f"docs/r2/raw/{raw_path(name).name}; normalized whole strip")
    evidence[prefix] = {
        "source": raw_path(name).name,
        "raw_boxes": boxes,
        "shared_scale": scale,
        "anchor": [256, 480],
        "frame_size": [512, 512],
        "raw_height_range": [min(x.height for x in images), max(x.height for x in images)],
        "per_frame_rescaling": False,
    }
    return frames


normalize("reference", 4, 2, "bobo-ref", [0, 1, 2, 3])
normalize("reference", 4, 2, "pip-ref", [4, 5, 6, 7])
normalize("bobo-poses", 4, 2, "bobo")
normalize("pip-poses", 4, 2, "pip")
prop_image = Image.open(RAW / "props.png").convert("RGBA")
# The generator did not honor the equal-cell boundary: use the actual empty
# inter-object gap, not the nominal center, so no ribbon fragment enters bell.
alpha = prop_image.getchannel("A").point(lambda a: 255 if a > 16 else 0)
empty = [
    x
    for x in range(prop_image.width * 2 // 5, prop_image.width * 7 // 10)
    if alpha.crop((x, 0, x + 1, prop_image.height)).getbbox() is None
]
split = (min(empty) + max(empty)) // 2
prop_cells = []
for bounds in [(0, 0, split, prop_image.height), (split, 0, prop_image.width, prop_image.height)]:
    im = prop_image.crop(bounds)
    box = im.getchannel("A").point(lambda a: 255 if a > 16 else 0).getbbox()
    prop_cells.append(im.crop(box))
for name, im in zip(["ribbon", "bell"], prop_cells):
    save(im, OUT / f"{name}.png", "docs/r2/raw/props.png; transparent cell crop, no retouch")
for name in ["forest", "terrain", "terrain-portrait", "foreground"]:
    save(Image.open(RAW / f"{name}.png"), OUT / f"{name}.png", f"docs/r2/raw/{name}.png; built-in ImageGen")
for raw_name, delivery_name in [
    ("reference", "reference-sheet"),
    ("bobo-poses", "bobo-pose-sheet"),
    ("pip-poses", "pip-pose-sheet"),
]:
    save(
        Image.open(raw_path(raw_name)),
        OUT / f"{delivery_name}.png",
        f"docs/r2/raw/{raw_path(raw_name).name}; built-in ImageGen, selected sheet",
    )
if (RAW / "pip-action.png").exists():
    normalize("pip-action", 4, 1, "pip-action")
if (RAW / "bobo-support.png").exists():
    normalize("bobo-support", 1, 1, "bobo-support")
stories = {}
for locale in ["en", "vi", "fr-FR", "es-ES"]:
    source = ROOT / f"samples/demo/dog-brown-746a342ce5-demo/stories/{locale}.json"
    story = json.loads(source.read_text(encoding="utf-8"))
    stories[locale] = {
        "title": story["title"],
        "sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
        "pages": [p for p in story["pages"] if p["number"] in [4, 6]],
    }
(ROOT / "frontend/src/r2Story.ts").write_text(
    "/* Generated from the preserved authored demo by scripts/prepare_r2_sprites.py. */\nexport const r2Story = "
    + json.dumps(stories, ensure_ascii=False, indent=2)
    + " as const;\n",
    encoding="utf-8",
)
evidence["files"] = {
    p.name: {"sha256": hashlib.sha256(p.read_bytes()).hexdigest(), "bytes": p.stat().st_size}
    for p in OUT.glob("*.png")
}
(ROOT / "docs/r2/normalization.json").write_text(json.dumps(evidence, indent=2) + "\n", encoding="utf-8")
print(f"Prepared {len(evidence['files'])} benchmark PNGs; shared-scale evidence retained.")
