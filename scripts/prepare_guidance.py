"""Prepare the short spoken prologue/help in the same voice as the story."""

import subprocess

from firefly.audio import wav_duration, write_wav
from firefly.config import ROOT, load_config
from firefly.media import ffmpeg_executable
from firefly.neural_demo_audio import NeuralSynth
from firefly.storage import EventLog, digest, write_json

TEXTS = [
    "Có một khu vườn, nơi mỗi người bạn đều có một điều tuyệt vời để sẻ chia.",
    "Dũng cảm, tò mò, tử tế, sáng tạo và kiên trì. Cùng nhau, những điều nhỏ làm nên phép màu.",
    "Một bức ảnh nhỏ sẽ mở ra chuyến phiêu lưu mới. Mình cùng chọn một người bạn nhé!",
    "Chạm vào một người bạn nhé.",
]


def main():
    config = load_config(ROOT / "config/demo-prepare.json")
    folder = ROOT / "frontend/public/narration"
    folder.mkdir(parents=True, exist_ok=True)
    synth = NeuralSynth(
        config["demo_narration"],
        ROOT / "outputs/.cache/neural-demo",
        EventLog(ROOT / "outputs/guidance-events.jsonl", "intro"),
    )
    clips = {}
    for index, text in enumerate(TEXTS):
        raw, _ = synth.synthesize(text, config["demo_narration"]["voices"]["vi"], "vi")
        stem = f"guidance-{index}-{digest(raw)[:10]}"
        wav = ROOT / f"outputs/{stem}.wav"
        write_wav(wav, raw)
        destination = folder / (stem + ".mp3")
        subprocess.run(
            [
                ffmpeg_executable(),
                "-v",
                "error",
                "-y",
                "-i",
                str(wav),
                "-codec:a",
                "libmp3lame",
                "-b:a",
                "64k",
                str(destination),
            ],
            check=True,
        )
        clips[text] = {
            "file": "/narration/" + destination.name,
            "duration": wav_duration(wav),
            "voice": config["demo_narration"]["voices"]["vi"],
        }
    write_json(folder / "guidance.json", clips)
    print("Prepared four natural narration clips for the prologue and contextual help.")


if __name__ == "__main__":
    main()
