from __future__ import annotations

import json
from pathlib import Path


def render_viewer(folder: Path, result: dict, stories: dict, manifest: dict):
    data = (
        json.dumps({"result": result, "stories": stories, "audio": manifest}, ensure_ascii=False)
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
        .replace("&", "\\u0026")
    )
    template = """<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Firefly Garden · Storybook</title>
<style>body{margin:0;background:#f7f2e6;color:#29463a;font:20px/1.7 system-ui,sans-serif}header,main{max-width:1050px;margin:auto;padding:20px}header{display:flex;gap:20px;align-items:center;flex-wrap:wrap}button,select{font:inherit;padding:10px 20px;border:1px solid #b8c7ad;border-radius:14px;background:#fffdf5;color:#29463a;cursor:pointer;min-height:48px}button:focus-visible,select:focus-visible{outline:3px solid #a85027}main{display:grid;grid-template-columns:1fr 1.2fr;gap:32px;background:#fffdf7;border-radius:28px;box-shadow:0 12px 45px #29463a10}img{width:100%;max-height:480px;object-fit:contain}h1{font:700 30px Georgia,serif;line-height:1.2}#text{font-size:25px}.word.active{background:#f6d985;border-radius:5px}footer{max-width:1000px;margin:20px auto;padding:12px;text-align:center}.muted{font-size:14px;color:#657562}audio{width:100%;margin-top:20px}#notice{background:#fff0c7;padding:10px 20px;border-radius:10px;font-size:15px}.dialogue{color:#8d4c2d}@media(max-width:650px){main{grid-template-columns:1fr;margin:10px}img{max-height:240px}#text{font-size:23px}header{gap:8px}}</style>
<header><strong>✦ Firefly Garden</strong><select id="lang" aria-label="Language"><option value="vi">Tiếng Việt</option><option value="en">English</option><option value="fr-FR">Français</option><option value="es-ES">Español</option></select><span id="counter"></span></header>
<main><div><img id="character" alt="Story character"><p class="muted" id="area"></p></div><div><p id="notice" hidden></p><h1 id="title"></h1><div id="text"></div><audio id="player" controls preload="metadata"></audio><p id="audio-note" class="muted"></p></div></main>
<footer><button id="prev">← Trang trước</button> <button id="next">Trang sau →</button><p class="muted">Giọng đọc được tạo bằng AI · Có thể dừng và nghe lại bất cứ lúc nào.</p></footer>
<script id="data" type="application/json">DATA_HERE</script>
<script>
const d=JSON.parse(document.getElementById('data').textContent);let page=0;const audio=document.getElementById('player');
function draw(){audio.pause();const lang=document.getElementById('lang').value;const s=d.stories[lang];const p=s.pages[page];document.getElementById('title').textContent=s.title;document.getElementById('counter').textContent=`${page+1} / ${s.pages.length}`;document.getElementById('area').textContent=p.area_id.replaceAll('_',' ');document.getElementById('character').src=(d.result.illustrations||{})[p.number]||d.result.character_file;const text=document.getElementById('text');text.replaceChildren();let i=0;for(const seg of p.segments){const para=document.createElement('p');if(seg.speaker!=='narrator')para.className='dialogue';for(const w of seg.text.split(/\\s+/)){const span=document.createElement('span');span.textContent=w+' ';span.className='word';span.dataset.index=i++;para.append(span)}text.append(para)}const clip=d.audio.pages.find(a=>a.language===lang&&a.page===page+1);audio.removeAttribute('src');if(clip?.file)audio.src=clip.file;audio.hidden=!clip?.file;document.getElementById('audio-note').textContent=clip?.file?'':'Bản dùng thử chưa có audio đã ghi. Chạy pipeline live để tạo file từng trang.';document.getElementById('notice').hidden=d.result.mode!=='demo';document.getElementById('notice').textContent='BẢN DÙNG THỬ · Truyện được soạn sẵn, không phải kết quả AI live.';document.getElementById('prev').disabled=page===0;document.getElementById('next').disabled=page===s.pages.length-1;}
document.getElementById('lang').onchange=draw;document.getElementById('prev').onclick=()=>{if(page>0){page--;draw()}};document.getElementById('next').onclick=()=>{if(page<d.stories[document.getElementById('lang').value].pages.length-1){page++;draw()}};audio.ontimeupdate=()=>{const clip=d.audio.pages.find(a=>a.language===document.getElementById('lang').value&&a.page===page+1);for(const el of document.querySelectorAll('.word'))el.classList.toggle('active',!!clip?.words.some(w=>w.index===+el.dataset.index&&w.start<=audio.currentTime&&audio.currentTime<w.end))};draw();
</script></html>"""
    (folder / "viewer.html").write_text(template.replace("DATA_HERE", data), encoding="utf-8")
