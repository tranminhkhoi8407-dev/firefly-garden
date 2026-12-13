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


def test_no_frames_from_a_sheet_that_failed_its_check(tmp_path):
    _sheet(tmp_path, passed=False)
    assert make_pose_frames(tmp_path) is None
    assert not (tmp_path / "poses").exists()
