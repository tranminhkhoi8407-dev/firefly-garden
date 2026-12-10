"""Prepare short native OpenAI character auditions; shared budget and cache apply."""

import copy
import json
import shutil

from firefly.audio import VoiceProvider
from firefly.config import ROOT, budget_path, load_config
from firefly.providers import prompt
from firefly.storage import Budget, EventLog, digest, write_json
from firefly.voice_cast import cast


def main():
    config = load_config()
    config["max_retries"] = 1
    cache = ROOT / "outputs/.cache/voice-previews"
    public = ROOT / "frontend/public/narration"
    cache.mkdir(parents=True, exist_ok=True)
    public.mkdir(parents=True, exist_ok=True)
    budget = Budget(budget_path(config, ROOT / "outputs"), config["max_cost_usd"])
    text = "Trong khu vườn Đom Đóm, mỗi người bạn đều có một điều tuyệt vời để sẻ chia. Mình cùng mở trang sách nhé!"
    clips = []
    for ident, profile in cast()["profiles"].items():
        cfg = copy.deepcopy(config)
        cfg["voice"]["delivery"] = "Speak fluent, natural Vietnamese. " + profile["delivery"]
        voice = profile["openai_voice"]
        key = digest(
            {"text": text, "voice": voice, "config": cfg["voice"], "prompt": prompt("voice", language="vi")}
        )[:12]
        cached = cache / (ident + "-" + key + ".wav")
        metadata = cache / (ident + "-" + key + ".json")
        if not (
            cached.exists()
            and metadata.exists()
            and json.loads(metadata.read_text(encoding="utf-8")).get("sha256") == digest(cached.read_bytes())
        ):
            result = VoiceProvider(
                cfg, EventLog(ROOT / "outputs/voice-previews.jsonl", ident), budget
            ).synthesize(text, "vi", voice, cached)
            write_json(metadata, {**result, "sha256": digest(cached.read_bytes())})
        result = json.loads(metadata.read_text(encoding="utf-8"))
        file = public / cached.name
        shutil.copy2(cached, file)
        clips.append(
            {
                "id": ident,
                "label": profile["label"],
                "voice": voice,
                "file": "/narration/" + file.name,
                "duration": result["duration"],
                "transcript": result.get("transcript", ""),
            }
        )
        print("Prepared", ident, voice, round(result["duration"], 1), "seconds", flush=True)
    write_json(
        public / "voices.json",
        {
            "model": config["voice"]["model"],
            "method": "Native character performance, not pitch shifting",
            "text": text,
            "clips": clips,
        },
    )
    cards = "".join(
        f'<article><img src="/art/{c["id"]}.webp" alt=""><h2>{c["label"]}</h2><audio controls preload="none" src="{c["file"]}"></audio></article>'
        for c in clips
    )
    html = (
        """<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nghe năm người bạn kể chuyện</title><style>body{background:#faf8f2;color:#315746;font:17px/1.6 system-ui;margin:0;padding:35px;max-width:1100px;margin:auto}h1{font:35px Georgia}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px}article{padding:22px;border-radius:22px;background:#e8eddf}img{height:160px;width:100%;object-fit:contain}h2{font-size:17px}audio{width:100%}p{max-width:700px;color:#78866d}a{color:inherit}</style><h1>Mỗi người bạn, một giọng kể</h1><p>Cùng một đoạn truyện, năm cách diễn xuất. Các giọng dưới đây được tạo bằng AI; bản nghe thử dùng OpenAI Realtime và được lưu sẵn.</p><main>"""
        + cards
        + """</main><p><a href="/">Về khu vườn</a></p><script>document.addEventListener('play',e=>document.querySelectorAll('audio').forEach(a=>{if(a!==e.target)a.pause()}),true)</script></html>"""
    )
    (ROOT / "frontend/public/voices.html").write_text(html, encoding="utf-8")
    print("Cumulative application budget:", budget.summary(), flush=True)


if __name__ == "__main__":
    main()
