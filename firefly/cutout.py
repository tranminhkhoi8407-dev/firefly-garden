"""Stand the generated main character in the painted garden: a local cut-out of the portrait.

Portraits are drawn on a plain cream background, so a background model seeded from the border
(OpenCV GrabCut) separates the figure without any paid request. The cut-out is framed like the
garden friends' 3D art (512 px square, figure 440 px tall, feet 32 px above the bottom) so both
friends stand at the same scale. A result that does not look like one clean figure is refused
and the stage keeps the cream portrait card.
"""

from __future__ import annotations

from pathlib import Path

FRAME, FIGURE, FLOOR = 512, 440, 32


def _mask(image):
    import cv2
    import numpy as np

    h, w = image.shape[:2]
    edge = np.concatenate([image[:8].reshape(-1, 3), image[-8:].reshape(-1, 3),
                           image[:, :8].reshape(-1, 3), image[:, -8:].reshape(-1, 3)])
    background = np.median(edge, axis=0)
    distance = np.linalg.norm(image.astype(float) - background, axis=2)
    mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    mask[distance > 40] = cv2.GC_PR_FGD
    mask[:6], mask[-6:], mask[:, :6], mask[:, -6:] = (cv2.GC_BGD,) * 4
    cv2.grabCut(image, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    figure = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(figure)
    if count < 2:
        return figure, distance, 0.0, None, (0, h)
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    share = stats[largest, cv2.CC_STAT_AREA] / max(1, int(stats[1:, cv2.CC_STAT_AREA].sum()))
    figure = np.where(labels == largest, 255, 0).astype(np.uint8)
    figure = cv2.morphologyEx(figure, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    # Background showing between legs or under a tail: large near-cream islands in the lower half
    # become transparent. White faces and chests (upper half) are never touched.
    ys = np.nonzero(figure.any(axis=1))[0]
    top, bottom = (int(ys[0]), int(ys[-1])) if len(ys) else (0, h)
    lower = np.zeros_like(figure, dtype=bool)
    lower[top + (bottom - top) // 2:] = True
    # Painted background is flat; fur, felt and clay always carry a little texture.
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(float)
    flat = np.sqrt(np.maximum(cv2.blur(gray * gray, (7, 7)) - cv2.blur(gray, (7, 7)) ** 2, 0)) < 2.5
    gaps = ((figure > 0) & (distance < 14) & flat & lower).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(gaps)
    for index in range(1, count):
        if stats[index, cv2.CC_STAT_AREA] > 0.004 * h * w:  # Paw highlights are small; leg gaps are not.
            figure[labels == index] = 0
    # The floor rim around the feet: flat background-coloured pixels in the lowest band.
    band = np.zeros_like(lower)
    band[max(top, bottom - max(10, (bottom - top) // 8)):] = True
    rgb = image[..., ::-1].astype(float)
    warm = (rgb[..., 0] - rgb[..., 2]) / np.maximum(rgb.mean(axis=2), 1) > 0.06  # Cream, not white fur.
    figure[(figure > 0) & band & flat & warm & (distance < 32)] = 0
    return figure, distance, share, background, (top, bottom)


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
        figure, _, share, _, _ = _mask(image)
    except cv2.error:  # A blank or one-colour image has nothing to separate.
        return {"ok": False, "reason": "no figure separable from the background"}
    area = float((figure > 0).mean())
    border = np.concatenate([figure[:4].ravel(), figure[-4:].ravel(), figure[:, :4].ravel(), figure[:, -4:].ravel()])
    report = {"ok": False, "figure_area": round(area, 3), "main_component_share": round(float(share), 3),
              "touches_border": bool((border > 0).mean() > 0.02), "method": "opencv_grabcut_from_cream_border"}
    if not 0.08 <= area <= 0.8:
        return {**report, "reason": "figure area outside 8-80% of the portrait"}
    if share < 0.97:
        return {**report, "reason": "more than one separate shape"}
    if report["touches_border"]:
        return {**report, "reason": "figure touches the portrait border"}
    alpha = cv2.GaussianBlur(figure, (3, 3), 0).astype(float)
    # The painted floor shadow under the feet is warm cream: fade it out over the lowest rows so the
    # figure stands in the grass instead of on a pale patch. Neutral white fur keeps its opacity.
    ys = np.nonzero(figure.any(axis=1))[0]
    if len(ys):
        top, bottom = int(ys[0]), int(ys[-1])
        start = bottom - max(12, (bottom - top) // 14)
        rgb = image[..., ::-1].astype(float)
        lightness = rgb.mean(axis=2)
        warm = (rgb[..., 0] - rgb[..., 2]) / np.maximum(lightness, 1)
        floor = (warm > 0.06) & (lightness > 170)
        rows = np.arange(h)[:, None]
        fade = np.clip((bottom - rows) / max(1, bottom - start), 0, 1)
        alpha = np.where(floor & (rows >= start), alpha * fade, alpha)
    alpha = alpha.astype(np.uint8)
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
