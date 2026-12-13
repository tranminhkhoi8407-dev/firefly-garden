"""Stand the generated main character in the painted garden: a local cut-out of the portrait.

Portraits are drawn on a plain cream background. Colour alone cannot separate a cream or white
animal from cream paper, so the figure is found by its outline instead: the background is what can
be reached from the image border without crossing an edge (OpenCV Canny on Lab). Everything inside
the outline stays, however close its colour is to the paper, so a pale face or paw is never cut.
The soft floor shadow is then removed only where it is paper-coloured, in the lower part of the
figure, connected to the outside and not behind a firm edge; paper closed off between legs only
where it forms one solid, smooth patch (matching fur is speckled).
No paid request is made. The cut-out is framed like the garden friends' 3D art (512 px square,
figure 440 px tall, feet 32 px above the bottom) so both friends stand at the same scale. A result
that does not look like one clean figure is refused and the stage keeps the cream portrait card.
"""

from __future__ import annotations

from pathlib import Path

FRAME, FIGURE, FLOOR = 512, 440, 32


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


def make_cutout(portrait: Path, destination: Path) -> dict:
    """Write a transparent, garden-framed cut-out. Returns a report; ``ok`` false means keep the card."""
    import cv2
    import numpy as np
    from PIL import Image

    image = cv2.imread(str(portrait))
    if image is None:
        return {"ok": False, "reason": "unreadable portrait"}
    h, w = image.shape[:2]
    try:
        figure, share, paper = _mask(image)
    except cv2.error:  # A blank or one-colour image has nothing to separate.
        return {"ok": False, "reason": "no figure separable from the background"}
    area = float((figure > 0).mean())
    border = np.concatenate([figure[:4].ravel(), figure[-4:].ravel(), figure[:, :4].ravel(), figure[:, -4:].ravel()])
    report = {"ok": False, "figure_area": round(area, 3), "main_component_share": round(float(share), 3),
              "touches_border": bool((border > 0).mean() > 0.02), "method": "opencv_outline_flood_from_cream_border"}
    if not 0.08 <= area <= 0.8:
        return {**report, "reason": "figure area outside 8-80% of the portrait"}
    if share < 0.97:
        return {**report, "reason": "more than one separate shape"}
    if report["touches_border"]:
        return {**report, "reason": "figure touches the portrait border"}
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
