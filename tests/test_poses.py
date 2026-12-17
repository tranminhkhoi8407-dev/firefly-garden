import json

from PIL import Image, ImageDraw

from firefly.poses import make_pose_frames


def _sheet(folder, second_animal_in=None, passed=True):
    sheet = Image.new("RGB", (1200, 600), (250, 240, 220))  # cream paper, like the real sheets
    draw = ImageDraw.Draw(sheet)
    for panel in range(4):
        x = panel * 300
        tall = 330 if panel != 2 else 200  # panel 3 is a lower pose (lying down)
        draw.ellipse((x + 90, 520 - tall, x + 210, 520), fill=(200, 110, 40))
        if panel == second_animal_in:
            draw.ellipse((x + 230, 440, x + 270, 500), fill=(240, 200, 30))
    sheet.save(folder / "sprites.png")
    contexts = [{"page": p, "pose": "test", "expression": "test"} for p in (1, 3, 5, 8)]
    (folder / "sprites-meta.json").write_text(json.dumps({"contexts": contexts}), encoding="utf-8")
    (folder / "sprites-check.json").write_text(json.dumps({"passed": passed}), encoding="utf-8")


def test_each_clean_panel_becomes_the_pose_of_its_page(tmp_path):
    _sheet(tmp_path)
    frames = make_pose_frames(tmp_path)
    assert frames == {str(p): f"poses/page-{p:02d}.png" for p in (1, 3, 5, 8)}
    first, lying = Image.open(tmp_path / frames["1"]), Image.open(tmp_path / frames["5"])
    assert first.size == (512, 512) and first.mode == "RGBA"
    assert first.getpixel((5, 5))[3] == 0  # transparent around the figure
    # One shared scale: the lower pose stays lower than the standing one.
    assert lying.getchannel("A").getbbox()[3] - lying.getchannel("A").getbbox()[1] < (
        first.getchannel("A").getbbox()[3] - first.getchannel("A").getbbox()[1]
    )


def test_a_panel_with_a_second_animal_is_skipped(tmp_path):
    _sheet(tmp_path, second_animal_in=0)
    frames = make_pose_frames(tmp_path)
    assert "1" not in frames and set(frames) == {"3", "5", "8"}
    report = json.loads((tmp_path / "pose-frames.json").read_text(encoding="utf-8"))
    assert report["paid_calls"] == 0
    assert report["panels"][0]["page"] == 1 and report["panels"][0]["reason"] == "more than one separate shape"


def test_a_thin_frame_line_around_a_panel_does_not_hide_the_pose(tmp_path):
    _sheet(tmp_path)
    with Image.open(tmp_path / "sprites.png") as source:
        sheet = source.convert("RGB")
    draw = ImageDraw.Draw(sheet)
    for panel in (0, 1):  # a closed white line just inside the panel, as in a real sheet
        draw.rectangle((panel * 300 + 2, 2, panel * 300 + 297, 597), outline=(255, 255, 255), width=3)
    sheet.save(tmp_path / "sprites.png")
    frames = make_pose_frames(tmp_path)
    assert set(frames) == {"1", "3", "5", "8"}
    report = json.loads((tmp_path / "pose-frames.json").read_text(encoding="utf-8"))
    assert [p.get("frame_line_removed", False) for p in report["panels"]] == [True, True, False, False]


def test_blue_sheet_drops_paper_between_legs_and_shadow_and_keeps_a_crossing_tail(tmp_path):
    _sheet(tmp_path)
    blue, shadow, fur = (148, 200, 232), (96, 150, 190), (240, 225, 200)  # a cream animal on blue paper
    sheet = Image.new("RGB", (1200, 600), blue)
    draw = ImageDraw.Draw(sheet)
    for x in (0, 300, 600, 900):
        draw.ellipse((x + 60, 505, x + 250, 535), fill=shadow)
        draw.ellipse((x + 80, 200, x + 220, 420), fill=fur)
        draw.rectangle((x + 90, 350, x + 130, 520), fill=fur)
        draw.rectangle((x + 170, 350, x + 210, 520), fill=fur)
    draw.rectangle((585, 300, 690, 315), fill=fur)  # the third animal's tail reaches into panel two
    sheet.save(tmp_path / "sprites.png")
    frames = make_pose_frames(tmp_path)
    assert set(frames) == {"1", "3", "5", "8"}
    report = json.loads((tmp_path / "pose-frames.json").read_text(encoding="utf-8"))
    assert {p["cut"] for p in report["panels"]} == {"blue paper"}
    for name in frames.values():
        frame = Image.open(tmp_path / name)
        solid = [frame.getpixel((x, y)) for y in range(512) for x in range(512)]
        solid = [p for p in solid if p[3] > 200]
        assert solid and not [p for p in solid if p[2] > p[0]]  # no blue left: paper, gap or shadow
    boxes = {p: Image.open(tmp_path / f).getchannel("A").getbbox() for p, f in frames.items()}
    assert boxes["5"][2] - boxes["5"][0] > 1.3 * (boxes["1"][2] - boxes["1"][0])  # the tail is whole


def test_pose_prompt_asks_for_the_main_animal_alone():
    from firefly.art import art_variables
    from firefly.providers import prompt

    text = prompt(
        "sprite", species="dog", color="white", visual="white dog",
        contexts=[{"page": 1, "pose": "dog sitting, duck walking", "expression": "calm"}], **art_variables(True),
    )
    assert "Draw ONLY the dog" in text and "Never draw a second animal" in text
    assert "sky-blue" in text and "Plain cream background" not in text


def test_no_frames_from_a_sheet_that_failed_its_check(tmp_path):
    _sheet(tmp_path, passed=False)
    assert make_pose_frames(tmp_path) is None
    assert not (tmp_path / "poses").exists()


def _pale_panel():
    """Cream animal on cream paper: a far leg in soft shade (paper colour, darker, fur texture, no firm
    edge) and a smooth floor shadow under it, like the cream Labrador sheet that lost its leg."""
    import cv2
    import numpy as np

    rng = np.random.default_rng(7)
    paper = np.array([220, 240, 250], np.float64)  # BGR
    panel = np.tile(paper, (600, 300, 1))
    yy, xx = np.mgrid[:600, :300]
    body = ((xx - 150) / 80) ** 2 + ((yy - 300) / 160) ** 2 <= 1
    panel[body] = (np.array([200, 225, 240]) + rng.normal(0, 6, (600, 300, 1)))[body]
    leg = cv2.GaussianBlur(((xx >= 175) & (xx <= 205) & (yy >= 380) & (yy <= 530)).astype(float), (0, 0), 9)
    panel = panel - 20 * leg[..., None] + leg[..., None] * rng.normal(0, 2.5, (600, 300, 1))
    floor = cv2.GaussianBlur(((yy >= 531) & (yy <= 545) & (xx >= 90) & (xx <= 230)).astype(float), (0, 0), 3)
    panel = panel - 18 * floor[..., None]
    return np.clip(panel, 0, 255).astype(np.uint8)


def test_pale_animal_keeps_its_shaded_leg_and_loses_the_floor_shadow():
    from firefly.cutout import _mask
    from firefly.poses import _pale_safe_mask

    panel = _pale_panel()
    old = _mask(panel)[0] > 0
    assert old[420:520, 184:196].mean() < 0.5  # the portrait rule takes the shaded leg for shadow

    figure, share, _ = _pale_safe_mask(panel)
    kept = figure > 0
    assert share > 0.97
    assert kept[420:520, 184:196].mean() > 0.9  # the leg stays
    assert kept[535:542, 100:170].mean() < 0.1  # the floor shadow still goes
