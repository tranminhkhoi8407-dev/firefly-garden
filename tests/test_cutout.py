"""Local stage cut-out contracts on synthetic images: not a quality measurement on real portraits."""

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
