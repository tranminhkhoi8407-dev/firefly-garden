"""Local stage cut-out contracts on synthetic images: not a quality measurement on real portraits."""

import pytest
from PIL import Image, ImageDraw, ImageFilter

from firefly.cutout import FLOOR, FRAME, make_cutout


def portrait(path, draw_figure=True):
    image = Image.new("RGB", (400, 400), (253, 246, 228))
    if draw_figure:
        noise = Image.effect_noise((400, 400), 18).convert("RGB")
        fur = Image.blend(Image.new("RGB", (400, 400), (230, 120, 40)), noise, 0.15)
        mask = Image.new("L", (400, 400), 0)
        ImageDraw.Draw(mask).ellipse((120, 80, 280, 330), fill=255)
        image.paste(fur, (0, 0), mask.filter(ImageFilter.GaussianBlur(1)))
    image.save(path)


def test_figure_on_cream_becomes_a_transparent_garden_framed_cutout(tmp_path):
    portrait(tmp_path / "character.png")
    report = make_cutout(tmp_path / "character.png", tmp_path / "cut.png")
    assert report["ok"], report
    with Image.open(tmp_path / "cut.png") as cut:
        assert cut.mode == "RGBA" and cut.size == (FRAME, FRAME)
        alpha = cut.getchannel("A")
        assert alpha.getpixel((5, 5)) == 0 and alpha.getpixel((FRAME // 2, FRAME // 2)) == 255
        box = alpha.point(lambda v: 255 if v > 20 else 0).getbbox()
        assert abs((FRAME - box[3]) - FLOOR) <= 2  # Feet on the same floor line as the garden friends.


def test_empty_portrait_keeps_the_card(tmp_path):
    portrait(tmp_path / "character.png", draw_figure=False)
    report = make_cutout(tmp_path / "character.png", tmp_path / "cut.png")
    assert not report["ok"] and not (tmp_path / "cut.png").exists()


def test_cream_animal_on_cream_paper_keeps_its_body_and_loses_its_floor_shadow(tmp_path):
    """The Fry case: fur the same colour as the paper inside a soft outline, above a floor shadow."""
    paper = (253, 246, 228)
    image = Image.new("RGB", (400, 400), paper)
    shadow = Image.new("L", (400, 400), 0)
    ImageDraw.Draw(shadow).ellipse((90, 300, 310, 350), fill=255)
    image.paste(Image.new("RGB", (400, 400), (236, 226, 204)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(14)))
    # Body = paper colour with the faint grain every clay/fur render has (a leg gap would be flat).
    body = Image.new("L", (400, 400), 0)
    ImageDraw.Draw(body).ellipse((140, 70, 260, 325), fill=255)
    grain = Image.blend(Image.new("RGB", (400, 400), paper), Image.effect_noise((400, 400), 40).convert("RGB"), 0.08)
    image.paste(grain, (0, 0), body)
    ImageDraw.Draw(image).ellipse((140, 70, 260, 325), outline=(214, 196, 162), width=3)
    image.save(tmp_path / "character.png")
    report = make_cutout(tmp_path / "character.png", tmp_path / "cut.png")
    assert report["ok"], report
    with Image.open(tmp_path / "cut.png") as cut:
        alpha = cut.getchannel("A")
        box = alpha.point(lambda v: 255 if v > 20 else 0).getbbox()
        middle = ((box[0] + box[2]) // 2, (box[1] + box[3]) // 2)
        assert alpha.getpixel(middle) == 255  # No hole where the fur matches the paper.
        width = box[2] - box[0]
        assert width < 0.62 * (box[3] - box[1])  # The wide floor shadow is gone, the figure is slim.


@pytest.mark.parametrize("fur", [(247, 245, 246), (240, 236, 232)])
def test_a_smooth_white_body_is_not_taken_for_floor_shadow(tmp_path, fur):
    """The white rabbit of 2026-12-17: the outline step kept its ears and face and dropped the white body."""
    paper = Image.new("RGB", (400, 400), (253, 246, 228))
    body = Image.new("L", (400, 400), 0)
    draw = ImageDraw.Draw(body)
    draw.ellipse((110, 170, 290, 350), fill=255)
    draw.ellipse((130, 90, 240, 210), fill=255)
    paper.paste(Image.new("RGB", (400, 400), fur), (0, 0), body.filter(ImageFilter.GaussianBlur(1)))
    draw = ImageDraw.Draw(paper)
    for x in (150, 200):  # grey ears and dark eyes
        draw.ellipse((x, 30, x + 28, 115), fill=(120, 112, 112))
        draw.ellipse((x + 5, 140, x + 17, 152), fill=(30, 24, 24))
    paper.save(tmp_path / "character.png")
    report = make_cutout(tmp_path / "character.png", tmp_path / "cut.png")
    assert report["ok"] and report["method"] == "opencv_grabcut_by_colour", report
    with Image.open(tmp_path / "cut.png") as cut:
        box = cut.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
        # Whole animal: ears, head and body give a tall figure (320 x 180); without the body it is nearly square.
        assert (box[3] - box[1]) > 1.6 * (box[2] - box[0])
        assert cut.getchannel("A").getpixel((FRAME // 2, FRAME - FLOOR - 60)) == 255
