"""Per-page pose frames for the reader, cut from the checked four-pose sheet. No paid request.

The pose sheet (sprites.png) has four panels, one per story moment (pages 1, 3, 5 and 8, recorded in
sprites-meta.json). Each panel is cut out with the same outline method as the main portrait
(firefly/cutout.py) and framed like the garden friends' art, so on those pages the reader can show
the animal in the pose the story describes instead of the one standing portrait.

All four frames share one scale (the tallest figure fills the frame height), so a lying or sitting
pose stays smaller than a standing one. A panel that does not separate into one clean figure (for
example one where a second animal slipped in) is skipped and the reader keeps the normal portrait
on that page. The decision for every panel is written to pose-frames.json.
"""

from __future__ import annotations

import json
from pathlib import Path

from .cutout import FIGURE, FLOOR, FRAME, _defringe, _mask
from .storage import write_json

POSE_DIR = "poses"
# A floor shadow is smooth paper; a pale animal's shaded leg keeps fur texture (measured: about 0.15 vs 1.4).
SHADOW_MAX_TEXTURE = 0.7
# What the texture rule gives back is kept only if it is tall like a leg (shaded legs measured at about 40%
# of the figure height); flat bits near the floor (under 45 px, about 8%) are still shadow.
RESTORE_MIN_HEIGHT = 0.15
REPORT = "pose-frames.json"


def _pale_safe_mask(panel):
    """The portrait mask, plus any shaded part of a pale animal that the floor-shadow rule took away.

    The portrait rule removes paper-coloured, slightly darker pixels low in the figure as floor shadow.
    For a cream or white animal on cream paper that also removes a far leg in shade (holes in the legs,
    stray bits by the paws). Masking again with a smooth-only shadow rule keeps those legs; of what it
    adds, only tall, leg-like parts are kept, so the real floor shadow stays removed.
    """
    import cv2
    import numpy as np

    strict, _, paper = _mask(panel)
    gentle, gentle_share, _ = _mask(panel, shadow_max_texture=SHADOW_MAX_TEXTURE)
    figure = strict > 0
    rows = np.nonzero((gentle > 0).any(axis=1))[0]
    if len(rows):
        height = rows[-1] - rows[0] + 1
        added = ((gentle > 0) & ~figure).astype(np.uint8)
        count, labels, stats, _ = cv2.connectedComponentsWithStats(added)
        for index in range(1, count):
            if stats[index, cv2.CC_STAT_HEIGHT] >= RESTORE_MIN_HEIGHT * height:
                figure |= labels == index
    figure = cv2.morphologyEx(figure.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    rows = np.nonzero(figure.any(axis=1))[0]
    if len(rows):
        # Thin floor-shadow strips still stuck to the paws: flat, so a tall opening removes them only
        # in the bottom band, while paws (much taller than the strips) stay whole.
        top, bottom = int(rows[0]), int(rows[-1])
        band = slice(bottom - int(0.12 * (bottom - top)), bottom + 1)
        opened = cv2.morphologyEx(figure, cv2.MORPH_OPEN, np.ones((31, 3), np.uint8))
        figure[band] = opened[band]
    count, labels, stats, _ = cv2.connectedComponentsWithStats(figure)
    if count < 2:
        return figure * 255, 0.0, paper
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    # The gentle mask's share tells "one animal" from "two" (the strict one can split a pale body).
    return np.where(labels == largest, 255, 0).astype(np.uint8), gentle_share, paper


def _figure(panel):
    """Return (rgba crop, report) for one panel, or (None, report) when it is not one clean figure."""
    import cv2
    import numpy as np
    from PIL import Image

    try:
        figure, share, paper = _pale_safe_mask(panel)
    except cv2.error:
        return None, {"reason": "no figure separable from the background"}
    area = float((figure > 0).mean())
    border = np.concatenate([figure[:4].ravel(), figure[-4:].ravel(), figure[:, :4].ravel(), figure[:, -4:].ravel()])
    report = {"figure_area": round(area, 3), "main_component_share": round(float(share), 3)}
    if not 0.04 <= area <= 0.8:
        return None, {**report, "reason": "figure area outside 4-80% of the panel"}
    if share < 0.97:
        return None, {**report, "reason": "more than one separate shape"}
    if (border > 0).mean() > 0.02:
        return None, {**report, "reason": "figure touches the panel border"}
    image = _defringe(panel, figure, paper)
    rgba = cv2.cvtColor(image, cv2.COLOR_BGR2RGBA)
    rgba[..., 3] = cv2.GaussianBlur(figure, (3, 3), 0)
    cut = Image.fromarray(rgba)
    box = cut.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
    if not box:
        return None, {**report, "reason": "empty figure"}
    return cut.crop(box), report


def make_pose_frames(folder: Path) -> dict | None:
    """Write poses/page-NN.png for each clean panel of a checked sheet. Returns {page: file} or None."""
    import cv2
    from PIL import Image

    sheet, meta_file, check_file = folder / "sprites.png", folder / "sprites-meta.json", folder / "sprites-check.json"
    if not (sheet.is_file() and meta_file.is_file() and check_file.is_file()):
        return None
    if not json.loads(check_file.read_text(encoding="utf-8")).get("passed"):
        return None
    contexts = json.loads(meta_file.read_text(encoding="utf-8")).get("contexts") or []
    image = cv2.imread(str(sheet))
    if image is None or len(contexts) != 4:
        return None
    height, width = image.shape[:2]
    panels = [image[:, i * width // 4 : (i + 1) * width // 4] for i in range(4)]
    cuts, panel_reports = [], []
    for context, panel in zip(contexts, panels):
        cut, report = _figure(panel)
        cuts.append(cut)
        panel_reports.append({"page": int(context["page"]), "pose": context.get("pose"), **report})
    kept = [c for c in cuts if c is not None]
    frames = {}
    if kept:
        tallest = max(c.height for c in kept)
        widest = max(c.width for c in kept)
        scale = min(FIGURE / tallest, (FRAME - 40) / widest)
        (folder / POSE_DIR).mkdir(exist_ok=True)
        for cut, report in zip(cuts, panel_reports):
            if cut is None:
                continue
            resized = cut.resize((max(1, round(cut.width * scale)), max(1, round(cut.height * scale))), Image.LANCZOS)
            frame = Image.new("RGBA", (FRAME, FRAME), (0, 0, 0, 0))
            frame.alpha_composite(resized, ((FRAME - resized.width) // 2, FRAME - FLOOR - resized.height))
            name = f"{POSE_DIR}/page-{report['page']:02d}.png"
            frame.save(folder / name)
            frames[str(report["page"])] = name
            report["file"] = name
    write_json(
        folder / REPORT,
        {
            "source": "sprites.png",
            "method": "four panels cut with the portrait's outline method; one shared scale; unclean panels skipped",
            "paid_calls": 0,
            "frames": frames,
            "panels": panel_reports,
        },
    )
    return frames or None
