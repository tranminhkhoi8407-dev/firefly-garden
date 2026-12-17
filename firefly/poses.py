"""Per-page pose frames for the reader, cut from the checked four-pose sheet. No paid request.

The pose sheet (sprites.png) has four panels, one per story moment (pages 1, 3, 5 and 8, recorded in
sprites-meta.json). Each panel is cut out with the same outline method as the main portrait
(firefly/cutout.py) and framed like the garden friends' art, so on those pages the reader can show
the animal in the pose the story describes instead of the one standing portrait.

All four frames share one scale (the tallest figure fills the frame height), so a lying or sitting
pose stays smaller than a standing one. A panel drawn inside a thin frame line is cut again without
its rim. A panel that does not separate into one clean figure (for example one where a second animal
slipped in) is skipped and the reader keeps the normal portrait on that page. The decision for every panel is written to pose-frames.json.

New sheets are drawn on flat sky blue (prompts/sprite.md), which no supported animal is. Those are cut by
colour over the whole sheet: blue between the legs and the blue floor shadow go, and a tail that
reaches slightly into the next panel stays whole. Older cream sheets keep the outline method, and the floor
shadow it leaves around the paws is then removed by colour (_without_floor), a bite the outline cut took
out of a pale animal is put back (_without_bites), and a cheek or paw that reaches a little into the next
panel is followed there.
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
# The image model sometimes draws a thin line around each panel. A closed line makes the whole panel count
# as "inside the outline" (measured: 97-99% of it), so that panel is cut again without its outer rim.
FRAME_RIM = 12 / 384
# OpenCV Lab b of the border: cream paper measures about 138-140, the flat sky blue about 108.
BLUE_PAPER_MAX_B = 118
# The colour recut of the paws may only take thin floor patches (measured: 1-7% of the figure). A larger cut
# means it took part of the animal, so the outline cut is kept.
FLOOR_MAX_SHARE = 0.15
# A missing piece is put back only when it is a real bite, not rim noise (measured: 0.9% of the figure for a
# cheek, at most 0.1% of scattered rim pixels on clean figures).
BITE_MIN_SHARE = 0.002
# How far a figure may be followed into the next panel, as a share of the panel width (measured: 10-15 of 384 px).
PANEL_OVERLAP = 24 / 384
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


def _without_floor(panel, figure):
    """Remove floor shadow and paper still stuck to the paws of a figure cut from cream paper.

    GrabCut learns the colours of this animal and of this paper, and decides only the lower 40% of the figure.
    It can take pixels away but never add any.
    """
    import cv2
    import numpy as np

    rows, columns = np.nonzero(figure)
    if not len(rows):
        return figure
    before = (figure > 0).astype(np.uint8)
    top, bottom = int(rows.min()), int(rows.max())
    line = top + int(0.6 * (bottom - top))
    marks = np.where(before > 0, cv2.GC_PR_FGD, cv2.GC_BGD).astype(np.uint8)
    marks[:line][cv2.erode(before, np.ones((9, 9), np.uint8))[:line] > 0] = cv2.GC_FGD
    # Only the lower part teaches the colours, so eyes and ears do not count as fur.
    box = (
        slice(max(0, top + int(0.45 * (bottom - top))), bottom + 40),
        slice(max(0, int(columns.min()) - 30), int(columns.max()) + 30),
    )
    local = marks[box].copy()
    if not (local == cv2.GC_FGD).any() or not (local == cv2.GC_BGD).any():
        return figure
    cv2.setRNGSeed(1)  # the same sheet always gives the same cut
    lab = cv2.cvtColor(panel, cv2.COLOR_BGR2LAB)[box].copy()
    cv2.grabCut(lab, local, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
    after = before.copy()
    after[box] &= np.isin(local, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    after[:line] = before[:line]
    count, labels, stats, _ = cv2.connectedComponentsWithStats(after)
    if count < 2:
        return figure
    after = labels == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    if after.sum() < (1 - FLOOR_MAX_SHARE) * before.sum():
        return figure
    return np.where(after, 255, 0).astype(np.uint8)


def _without_bites(panel, figure):
    """Put back a solid piece the outline cut took out of a pale animal, for example a white cheek on cream.

    Only the upper 60% of the figure: near the paws a solid pale piece is floor shadow, not fur.
    """
    import cv2
    import numpy as np

    before = (figure > 0).astype(np.uint8)
    rows = np.nonzero(before.any(axis=1))[0]
    if not len(rows):
        return figure
    top, height = int(rows[0]), int(rows[-1] - rows[0])
    reach = int(0.12 * height) | 1
    near = cv2.dilate(before, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (reach, reach)))
    marks = np.full(before.shape, cv2.GC_BGD, np.uint8)
    marks[near > 0] = cv2.GC_PR_BGD
    marks[before > 0] = cv2.GC_PR_FGD
    marks[cv2.erode(before, np.ones((9, 9), np.uint8)) > 0] = cv2.GC_FGD
    if not (marks == cv2.GC_FGD).any() or not np.isin(marks, (cv2.GC_BGD, cv2.GC_PR_BGD)).any():
        return figure
    cv2.setRNGSeed(1)
    lab = cv2.cvtColor(panel, cv2.COLOR_BGR2LAB)
    cv2.grabCut(lab, marks, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
    missing = (np.isin(marks, (cv2.GC_FGD, cv2.GC_PR_FGD)) & (before == 0)).astype(np.uint8)
    missing[top + int(0.6 * height) :] = 0
    solid = cv2.morphologyEx(missing, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    after = before.copy()
    for index in range(1, count):
        if stats[index, cv2.CC_STAT_AREA] >= BITE_MIN_SHARE * before.sum():
            after |= cv2.dilate((labels == index).astype(np.uint8), np.ones((9, 9), np.uint8)) & missing
    if (after == before).all():
        return figure
    return cv2.morphologyEx(after, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) * 255


def _blueness(image, paper_b):
    """0 for any neutral or warm colour, 1 for the blue paper; a shadow on the paper is blue too."""
    import cv2
    import numpy as np

    b = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)[..., 2].astype(np.float32)
    return np.clip((128 - b) / (128 - paper_b), 0, 2)


def _blue_sheet(sheet):
    """Cut all four figures from a sheet on flat blue paper, or None when the paper is not blue."""
    import cv2
    import numpy as np
    from PIL import Image

    lab = cv2.cvtColor(sheet, cv2.COLOR_BGR2LAB)
    rim = np.concatenate([lab[:8].reshape(-1, 3), lab[-8:].reshape(-1, 3), lab[:, :8].reshape(-1, 3), lab[:, -8:].reshape(-1, 3)])
    paper_b = float(np.median(rim[:, 2]))
    if paper_b > BLUE_PAPER_MAX_B:
        return None
    height, width = sheet.shape[:2]
    panel_area = height * width / 4
    blue = _blueness(sheet, paper_b)
    solid = cv2.morphologyEx((blue < 0.5).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    # A bluish speck inside the figure (a catchlight in an eye) is the animal; real paper between legs is fully blue.
    holes, labels, stats, _ = cv2.connectedComponentsWithStats(1 - solid, connectivity=4)
    for index in range(1, holes):
        area = stats[index, cv2.CC_STAT_AREA]
        if area < 8 or (area < 0.001 * panel_area and blue[labels == index].mean() < 0.75):
            solid[labels == index] = 1
    count, labels, stats, centers = cv2.connectedComponentsWithStats(solid)
    shapes = [[] for _ in range(4)]
    for index in range(1, count):
        if stats[index, cv2.CC_STAT_AREA] >= 0.0005 * panel_area:
            shapes[min(3, int(centers[index][0] * 4 / width))].append(index)
    results = []
    for panel in shapes:
        if not panel:
            results.append((None, {"reason": "no figure separable from the background"}))
            continue
        main = max(panel, key=lambda index: stats[index, cv2.CC_STAT_AREA])
        x, y, w, h, area = (int(v) for v in stats[main])
        share = area / sum(int(stats[index, cv2.CC_STAT_AREA]) for index in panel)
        report = {"figure_area": round(area / panel_area, 3), "main_component_share": round(share, 3), "cut": "blue paper"}
        if not 0.04 <= area / panel_area <= 0.8 or w > 1.2 * width / 4:
            results.append((None, {**report, "reason": "figure area outside 4-80% of the panel"}))
            continue
        if share < 0.97:
            results.append((None, {**report, "reason": "more than one separate shape"}))
            continue
        if x <= 2 or y <= 2 or x + w >= width - 2 or y + h >= height - 2:
            results.append((None, {**report, "reason": "figure touches the sheet border"}))
            continue
        box = slice(max(0, y - 8), y + h + 8), slice(max(0, x - 8), x + w + 8)
        figure, colour = (labels[box] == main).astype(np.uint8), sheet[box]
        # The outermost pixels mix fur with blue: drop one, then give the rim the colour just inside it.
        figure = cv2.erode(figure, np.ones((3, 3), np.uint8))
        inside = cv2.erode(figure, np.ones((7, 7), np.uint8)).astype(np.float32)
        weight = cv2.GaussianBlur(inside, (0, 0), 3)
        nearby = cv2.GaussianBlur(colour.astype(np.float32) * inside[..., None], (0, 0), 3) / np.maximum(weight, 1e-3)[..., None]
        tinted = (inside == 0) & (weight > 0.02) & (blue[box] > 0.03)
        colour = np.where(tinted[..., None], nearby, colour).astype(np.uint8)
        rgba = cv2.cvtColor(colour, cv2.COLOR_BGR2RGBA)
        rgba[..., 3] = cv2.GaussianBlur(figure * 255, (3, 3), 0)
        cut = Image.fromarray(rgba)
        results.append((cut.crop(cut.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()), report))
    return results


def _figure(sheet, index):
    """Cut one panel of a cream sheet, with a second try when the panel edge or a frame line got in the way."""
    width = sheet.shape[1]
    left, right = index * width // 4, (index + 1) * width // 4
    panel = sheet[:, left:right]
    cut, report = _cut(panel)
    at_edge = report.pop("at_panel_edge", False)
    if report.get("figure_area", 0) > 0.8:
        # Closed in by a thin frame line: cut again without the rim.
        rim = max(1, round(panel.shape[1] * FRAME_RIM))
        cut, report = _cut(panel[rim:-rim, rim:-rim])
        report.pop("at_panel_edge", None)
        report["frame_line_removed"] = True
    elif at_edge or report.get("figure_area") == 0:
        # A cheek or paw reaches a little into the next panel (it can even open the outline, so that nothing is
        # found): cut again with a wider panel. A panel refused for touching the border broadly stays refused:
        # there the next panel holds a second animal or a fence.
        extra = round(width / 4 * PANEL_OVERLAP)
        wider, wider_report = _cut(sheet[:, max(0, left - extra) : min(width, right + extra)])
        wider_report.pop("at_panel_edge", None)
        if wider is not None and (cut is None or wider.width > cut.width):
            return wider, {**wider_report, "followed_into_next_panel": True}
    return cut, report


def _cut(panel):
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
    figure = _without_bites(panel, _without_floor(panel, figure))
    report["at_panel_edge"] = bool(figure[:, :2].any() or figure[:, -2:].any())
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
    cuts, panel_reports = [], []
    for context, (cut, report) in zip(contexts, _blue_sheet(image) or [_figure(image, i) for i in range(4)]):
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
            "method": "four panels cut by colour (blue paper) or with the portrait's outline method (cream paper); one shared scale; unclean panels skipped",
            "paid_calls": 0,
            "frames": frames,
            "panels": panel_reports,
        },
    )
    return frames or None
