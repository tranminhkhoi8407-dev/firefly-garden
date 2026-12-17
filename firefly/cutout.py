"""Stand the generated main character in the painted garden: a local cut-out of the portrait.

Portraits are drawn on a plain cream background. Colour alone cannot separate a cream or white
animal from cream paper, so the figure is found by its outline instead: the background is what can
be reached from the image border without crossing an edge (OpenCV Canny on Lab). Everything inside
the outline stays, however close its colour is to the paper, so a pale face or paw is never cut.
The soft floor shadow is then removed only where it is paper-coloured, in the lower part of the
figure, connected to the outside and not behind a firm edge; paper closed off between legs only
where it forms one solid, smooth patch (matching fur is speckled).
A second mask by colour (GrabCut) takes over when the outline falls apart, and tidies the paws otherwise.
No paid request is made. The cut-out is framed like the garden friends' 3D art (512 px square,
figure 440 px tall, feet 32 px above the bottom) so both friends stand at the same scale. A result
that does not look like one clean figure is refused and the stage keeps the cream portrait card.
"""

from __future__ import annotations

from pathlib import Path

FRAME, FIGURE, FLOOR = 512, 440, 32
# The colour recut of the paws may only take thin floor patches (measured: 1-7% of the figure). A larger cut
# means it took part of the animal, so the outline cut is kept.
FLOOR_MAX_SHARE = 0.15


def _edges(lab, low, high, grow=3):
    import cv2
    import numpy as np

    edges = np.zeros(lab.shape[:2], np.uint8)
    for channel in range(3):
        edges |= cv2.Canny(lab[..., channel], low, high)
    return cv2.dilate(edges, np.ones((grow, grow), np.uint8)) > 0


def _outside(free):
    """Pixels of `free` connected (4-neighbour) to the image border."""
    import cv2
    import numpy as np

    _, labels = cv2.connectedComponents(free.astype(np.uint8), connectivity=4)
    border = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))) - {0}
    return np.isin(labels, list(border))


def _mask(image, shadow_max_texture: float | None = None):
    """Figure mask (0/255), share of the largest shape and the paper colour (BGR).

    ``shadow_max_texture``: when set, a "floor shadow" pixel must also be smooth (local grey standard
    deviation below this value). A floor shadow on paper is smooth; a pale animal's far leg in shade is
    the same colour but keeps its fur texture, so it is no longer taken for shadow (used for pose frames).
    """
    import cv2
    import numpy as np

    h, w = image.shape[:2]
    lab8 = cv2.cvtColor(cv2.GaussianBlur(image, (3, 3), 0), cv2.COLOR_BGR2LAB)
    lab = lab8.astype(np.int16)
    # 1. Outline: faint edges (4/12) still close the silhouette of a cream animal on cream paper.
    figure = (~_outside(~_edges(lab8, 4, 12))).astype(np.uint8)
    figure = cv2.erode(figure, np.ones((3, 3), np.uint8))
    edge = np.concatenate([lab[:8].reshape(-1, 3), lab[-8:].reshape(-1, 3),
                           lab[:, :8].reshape(-1, 3), lab[:, -8:].reshape(-1, 3)])
    paper = np.median(edge, axis=0)
    ys = np.nonzero(figure.any(axis=1))[0]
    if not len(ys):
        return figure * 255, 0.0, paper
    top, bottom = int(ys[0]), int(ys[-1])
    # 2. Floor shadow and leg gaps: paper-coloured (same hue, at most darker), lower 40% of the
    #    figure, reachable from outside without crossing a firm edge (12/36), so never a paw.
    lower = np.zeros((h, w), bool)
    lower[top + int(0.6 * (bottom - top)):] = True
    paper_like = ((np.abs(lab[..., 1] - paper[1]) <= 8) & (np.abs(lab[..., 2] - paper[2]) <= 14)
                  & (lab[..., 0] <= paper[0] + 4) & (lab[..., 0] >= paper[0] - 90))
    shadow = (figure > 0) & lower & paper_like & ~_edges(lab8, 12, 36)
    if shadow_max_texture is not None:
        grey = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(float)
        texture = np.sqrt(np.maximum(cv2.blur(grey * grey, (7, 7)) - cv2.blur(grey, (7, 7)) ** 2, 0))
        shadow &= texture < shadow_max_texture
    figure[_outside(shadow | (figure == 0)) & shadow] = 0
    # 3. Paper seen between legs but closed off by them: a solid, smooth, exactly paper-coloured
    #    patch in the lower part. Fur that happens to match the paper is speckled, never solid.
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(float)
    smooth = np.sqrt(np.maximum(cv2.blur(gray * gray, (7, 7)) - cv2.blur(gray, (7, 7)) ** 2, 0)) < 2.5
    bare = ((figure > 0) & smooth & (np.abs(lab[..., 1] - paper[1]) <= 4)
            & (np.abs(lab[..., 2] - paper[2]) <= 6) & (lab[..., 0] >= paper[0] - 25))
    bare[: top + int(0.55 * (bottom - top))] = False
    count, labels, stats, _ = cv2.connectedComponentsWithStats(bare.astype(np.uint8))
    for index in range(1, count):
        if stats[index, cv2.CC_STAT_AREA] < 0.003 * h * w:
            continue
        patch = (labels == index).astype(np.uint8)
        contours, _ = cv2.findContours(patch, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        hull = cv2.contourArea(cv2.convexHull(max(contours, key=cv2.contourArea)))
        if stats[index, cv2.CC_STAT_AREA] >= 0.8 * max(hull, 1):
            figure[cv2.dilate(patch, np.ones((5, 5), np.uint8)) > 0] = 0
    figure = cv2.morphologyEx(figure, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(figure)
    if count < 2:
        return figure * 255, 0.0, paper
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    share = stats[largest, cv2.CC_STAT_AREA] / max(1, int(stats[1:, cv2.CC_STAT_AREA].sum()))
    figure = np.where(labels == largest, 255, 0).astype(np.uint8)
    paper_bgr = cv2.cvtColor(np.uint8([[paper]]), cv2.COLOR_LAB2BGR)[0, 0]
    return figure, float(share), paper_bgr


def _defringe(image, figure, paper):
    """Edge pixels still tinted by the cream paper take the colour of the figure just inside."""
    import cv2
    import numpy as np

    inside = cv2.erode((figure > 0).astype(np.uint8), np.ones((7, 7), np.uint8)).astype(np.float32)
    total = cv2.GaussianBlur(image.astype(np.float32) * inside[..., None], (0, 0), 3)
    weight = cv2.GaussianBlur(inside, (0, 0), 3)
    nearby = total / np.maximum(weight, 1e-3)[..., None]
    rim = (figure > 0) & (inside == 0) & (weight > 0.05)
    tinted = np.linalg.norm(image.astype(float) - paper.astype(float), axis=2) < 45
    result = image.copy()
    result[rim & tinted] = nearby[rim & tinted].astype(np.uint8)
    return result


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


def _colour_figure(image, outline):
    """Figure mask by colour, for a pale animal whose outline the cream paper swallows. Returns (mask, share).

    The outline mask still gives a few sure pieces (ears, eyes, face); GrabCut learns the fur from them and the
    paper from the border, and finds the white body in between.
    """
    import cv2
    import numpy as np

    h, w = image.shape[:2]
    rows, columns = np.nonzero(outline)
    if not len(rows):
        return outline, 0.0
    marks = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    rim = max(1, int(0.03 * w))
    marks[:rim] = marks[-rim:] = marks[:, :rim] = marks[:, -rim:] = cv2.GC_BGD
    hull = np.zeros((h, w), np.uint8)
    cv2.fillConvexPoly(hull, cv2.convexHull(np.column_stack([columns, rows]).astype(np.int32)), 1)
    marks[hull > 0] = cv2.GC_PR_FGD
    marks[cv2.erode((outline > 0).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0] = cv2.GC_FGD
    if not (marks == cv2.GC_FGD).any():
        return outline, 0.0
    cv2.setRNGSeed(1)  # the same portrait always gives the same cut
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
    cv2.grabCut(lab, marks, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    figure = np.isin(marks, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    figure = cv2.morphologyEx(figure, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(figure)
    if count < 2:
        return outline, 0.0
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    share = stats[largest, cv2.CC_STAT_AREA] / int(stats[1:, cv2.CC_STAT_AREA].sum())
    figure = (labels == largest).astype(np.uint8)
    # Small specks inside (a catchlight, a pale patch of fur) belong to the animal.
    holes, labels, stats, _ = cv2.connectedComponentsWithStats(1 - figure, connectivity=4)
    for index in range(1, holes):
        if stats[index, cv2.CC_STAT_AREA] < 0.002 * h * w:
            figure[labels == index] = 1
    return figure * 255, float(share)


def _judge(figure, share, method) -> dict:
    """Report on a mask; a ``reason`` means it is not one clean figure."""
    import numpy as np

    area = float((figure > 0).mean())
    border = np.concatenate([figure[:4].ravel(), figure[-4:].ravel(), figure[:, :4].ravel(), figure[:, -4:].ravel()])
    report = {"ok": False, "figure_area": round(area, 3), "main_component_share": round(float(share), 3),
              "touches_border": bool((border > 0).mean() > 0.02), "method": method}
    if not 0.08 <= area <= 0.8:
        report["reason"] = "figure area outside 8-80% of the portrait"
    elif share < 0.97:
        report["reason"] = "more than one separate shape"
    elif report["touches_border"]:
        report["reason"] = "figure touches the portrait border"
    return report


def make_cutout(portrait: Path, destination: Path) -> dict:
    """Write a transparent, garden-framed cut-out. Returns a report; ``ok`` false means keep the card."""
    import cv2
    from PIL import Image

    image = cv2.imread(str(portrait))
    if image is None:
        return {"ok": False, "reason": "unreadable portrait"}
    h, w = image.shape[:2]
    try:
        figure, share, paper = _mask(image)
    except cv2.error:  # A blank or one-colour image has nothing to separate.
        return {"ok": False, "reason": "no figure separable from the background"}
    report = _judge(figure, share, "opencv_outline_flood_from_cream_border")
    # By colour as well: it finds a smooth white body that the outline step took for floor shadow (only ears and
    # face are left then) and follows the paws more closely. It is used when it keeps what the outline found. A
    # cream animal in the paper's own colour loses its body there instead, so the outline result stays.
    coloured, coloured_share = _colour_figure(image, figure)
    second = _judge(coloured, coloured_share, "opencv_grabcut_by_colour")
    kept = ((coloured > 0) & (figure > 0)).sum() / max(1, (figure > 0).sum())
    if "reason" not in second and ("reason" in report or kept >= 0.9):
        figure, report = coloured, second
    if "reason" in report:
        return report
    figure = _without_floor(image, figure)
    image = _defringe(image, figure, paper)
    alpha = cv2.GaussianBlur(figure, (3, 3), 0)
    rgba = cv2.cvtColor(image, cv2.COLOR_BGR2RGBA)
    rgba[..., 3] = alpha
    cut = Image.fromarray(rgba)
    box = cut.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
    cut = cut.crop(box)
    scale = min(FIGURE / cut.height, (FRAME - 40) / cut.width)
    cut = cut.resize((max(1, round(cut.width * scale)), max(1, round(cut.height * scale))), Image.LANCZOS)
    frame = Image.new("RGBA", (FRAME, FRAME), (0, 0, 0, 0))
    frame.alpha_composite(cut, ((FRAME - cut.width) // 2, FRAME - FLOOR - cut.height))
    destination.parent.mkdir(parents=True, exist_ok=True)
    frame.save(destination)
    return {**report, "ok": True, "file": destination.name, "source_size": [w, h]}
