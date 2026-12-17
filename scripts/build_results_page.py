"""Build samples/live/index.html: the results page for the brief's three sample photos.

Everything on the page is read from the packaged files of each book (scan.json, the portraits,
stories/*.json, audio-manifest.json, result.json) and from docs/evidence/scan/metrics.json. Nothing is
typed in by hand. Each story page shows its scene the way the reader does: the area's painted garden
background (static app artwork), the generated character (in the page's own pose when there is one) and the
garden friend's authored art. A book with its own scene pictures shows those. The page uses relative links only, so it opens straight from the folder (file://),
with no server, no key and no paid request.

Run from the repository root: `python scripts/build_results_page.py`
"""

from __future__ import annotations

import html
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from firefly.config import character  # noqa: E402
from firefly.validation import words  # noqa: E402

LIVE = ROOT / "samples/live"
ART = "../../frontend/public/art"
# The same artwork per story area as AREA_BACKDROP and Scenery in frontend/src/StoryScene.tsx.
BACKDROPS = {
    "leaf_gate": ["scenes/leaf-gate.webp"],
    "flower_meadow": ["scenes/flower-meadow.webp"],
    "windy_hill": ["scenes/windy-hill.webp"],
    "lotus_pond": ["scenes/lotus-pond.webp"],
    "lantern_tree": ["scenes/firefly-oak.webp"],
    "brook_bridge": ["r3/forest-1280.webp", "r3/terrain-1280.webp"],
}
BONUS_BOOK = "photo-faithful-2_5d"  # one live book that also has eight generated scene pictures
VIDEO = "../../docs/demo/firefly-demo.mp4"
LANGUAGES = [("en", "English"), ("vi", "Tiếng Việt"), ("fr-FR", "Français"), ("es-ES", "Español")]


def read(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def esc(value) -> str:
    return html.escape(str(value), quote=True)


def scene_html(page: dict, result: dict, folder: str, names: tuple[str, str], area: str) -> str:
    """The picture of one story page: its generated scene, or the reader's stage built from layers."""
    number = str(page["number"])
    scene = (result.get("illustrations") or {}).get(number)
    label = f"Page {number}, {area}: {names[0]} and {names[1]}"
    if scene:
        return f'<div class="stage"><img class="bg" loading="lazy" src="{esc(folder + "/" + scene)}" alt="{esc(label)}"></div>'
    pose = (result.get("pose_frames") or {}).get(number)
    hero = pose or result.get("character_cutout_file")
    friend = ROOT / "frontend/public/art/r3" / f'{result["supporting_id"]}-1.webp'
    if not hero or not friend.is_file() or page["area_id"] not in BACKDROPS:
        return ""
    layers = "".join(
        f'<img class="bg" loading="lazy" src="{ART}/{file}" alt="">' for file in BACKDROPS[page["area_id"]]
    )
    return (
        f'<div class="stage" role="img" aria-label="{esc(label)}">{layers}'
        f'<img class="hero" loading="lazy" src="{esc(folder + "/" + hero)}" alt="">'
        f'<img class="friend" loading="lazy" src="{ART}/r3/{friend.name}" alt="">'
        + ('<span class="pose">own pose</span>' if pose else "")
        + "</div>"
    )


def page_html(page: dict, cast: dict, clip: dict | None, folder: str, scene: str) -> str:
    lines = []
    for segment in page["segments"]:
        who = cast.get(segment["speaker"])
        text = esc(segment["text"])
        lines.append(f'<span class="say"><b>{esc(who)}:</b> {text}</span>' if who else f"<span>{text}</span>")
    audio = (
        f'<audio controls preload="none" src="{esc(folder + "/" + clip["file"])}"></audio>'
        f'<span class="muted">{clip["duration"]:.1f} s · {len(clip["words"])} words timed</span>'
        if clip
        else '<span class="muted">no clip</span>'
    )
    return (
        f'<li>{scene}<div class="words"><span class="muted">Page {page["number"]}</span>'
        f'<p>{" ".join(lines)}</p><div class="clip">{audio}</div></div></li>'
    )


def book_html(
    folder: Path, title: str = "", intro: str = "", portrait: str = "Character (3D clay portrait)"
) -> tuple[str, dict]:
    name = folder.name
    result = read(folder / "result.json")
    scan = read(folder / "scan.json")
    world = read(folder / "world.used.json")
    stories = {lang: read(folder / path) for lang, path in result["story_files"].items()}
    manifest = read(folder / "audio-manifest.json")
    clips = {(p["language"], p["page"]): p for p in manifest["pages"]}
    en = stories["en"]
    counts = [len(words(" ".join(s["text"] for s in p["segments"]))) for p in en["pages"]]
    main, support = character(en["main_id"], world), character(en["supporting_id"], world)
    areas = {a["id"]: a for a in world["areas"]}
    flags = sorted((result.get("bonus_failures") or {}).keys())

    pictures = [
        ("input.jpg", "Input photo"),
        (result.get("character_painted_file"), "Photo-faithful 2.5D painting"),
        (result.get("character_file"), portrait),
        ("sprites.png", "Four-pose sheet from four story pages"),
    ]
    figures = "".join(
        f'<figure><img loading="lazy" src="{esc(name + "/" + file)}" alt="{esc(label)}"><figcaption>{esc(label)}</figcaption></figure>'
        for file, label in pictures
        if file and (folder / file).is_file()
    )
    tabs = []
    for index, (lang, label) in enumerate(LANGUAGES):
        story = stories[lang]
        cast = {
            en["main_id"]: main["locales"][lang]["name"],
            en["supporting_id"]: support["locales"][lang]["name"],
        }
        pages = "".join(
            page_html(
                p,
                cast,
                clips.get((lang, p["number"])),
                name,
                scene_html(p, result, name, tuple(cast.values()), areas[p["area_id"]]["locales"][lang]["name"]),
            )
            for p in story["pages"]
        )
        tabs.append(
            f'<details{" open" if index == 0 else ""}><summary>{esc(label)} — <i>{esc(story["title"])}</i></summary>'
            f"<ol>{pages}</ol></details>"
        )
    poses_note = ""
    pose_report = folder / "pose-frames.json"
    if pose_report.is_file():
        report = read(pose_report)
        used = ", ".join(str(p["page"]) for p in report["panels"] if p.get("file"))
        skipped = "; ".join(f'page {p["page"]}: {p["reason"]}' for p in report["panels"] if not p.get("file"))
        poses_note = (
            "<p class=\"muted\"><b>Story poses (bonus).</b> The image API drew the pose sheet from the character and "
            "four story moments, and a vision check passed it (<a href=\"" + esc(name) + "/sprites-check.json\">check</a>). "
            "Each panel is cut out locally; the reader shows the pose on its page"
            + (f" (pages {esc(used)})" if used else "")
            + "."
            + (f" Panels not used, the page keeps the portrait: {esc(skipped)}." if skipped else "")
            + "</p>"
        )
    used_areas = sorted({areas[p["area_id"]]["locales"]["en"]["name"] for p in en["pages"]})
    section = f"""
<section id="{esc(name)}">
  <h2>{esc(title or result["input_name"])}</h2>
  {intro}
  <div class="facts">
    <div><span class="k">Species</span><span class="v">{esc(scan["species"])}</span></div>
    <div><span class="k">Main color</span><span class="v">{esc(scan["color"])}</span></div>
    <div><span class="k">Confidence</span><span class="v">{scan["confidence"]:.2f}</span></div>
    <div><span class="k">Main character</span><span class="v">{esc(main["locales"]["en"]["name"])}</span></div>
    <div><span class="k">Supporting</span><span class="v">{esc(support["locales"]["en"]["name"])}</span></div>
    <div><span class="k">English words / page</span><span class="v">{min(counts)}–{max(counts)}</span></div>
  </div>
  <p class="muted">Scan reason: {esc(scan["reason"])}</p>
  <div class="pics">{figures}</div>
  {poses_note}
  <p class="muted">Areas: {esc(", ".join(used_areas))}. Audio: {len(manifest["pages"])} clips ({esc(manifest["provider"])}).
  {"Flags kept for a human: " + esc(", ".join(flags)) + "." if flags else "No flags."}
  Open the <a href="{esc(name)}/viewer.html">interactive viewer</a> (word highlighting),
  the <a href="{esc(name)}/events.jsonl">step log</a> or the <a href="{esc(name)}/quality/">review rounds</a>.</p>
  {"".join(tabs)}
</section>"""
    stats = {"clips": len(manifest["pages"]), "timed": sum(len(p["words"]) for p in manifest["pages"]), "counts": counts}
    return section, stats


def main():
    summary = read(LIVE / "batch-summary.json")
    books = [LIVE / p["id"] for p in summary["photos"]]
    sections, totals = [], {"clips": 0, "timed": 0, "counts": []}
    for folder in books:
        section, stats = book_html(folder)
        sections.append(section)
        totals["clips"] += stats["clips"]
        totals["timed"] += stats["timed"]
        totals["counts"] += stats["counts"]
    bonus, _ = book_html(
        LIVE / BONUS_BOOK,
        "Bonus book: eight scenes drawn for the story",
        '<p class="muted">A separate live book of 2026-12-12, not one of the three photos. Here the image API also drew a '
        "picture for every page (Part B illustrations bonus: eight more image calls), which the default profile "
        "leaves out. Its source photo is not published.</p>",
        "Character (earlier 2.5D style)",
    )
    metrics = read(ROOT / "docs/evidence/scan/metrics.json")
    scan_rows = "".join(
        f"<tr><td>{esc(r['file'])}</td><td>{esc(r['expected_species'])} / {esc(r['expected_color'] or '—')}</td>"
        f"<td>{esc(r['prediction']['species'])} / {esc(r['prediction']['color'] or '—')}</td></tr>"
        for r in metrics["rows"]
    )
    m = {k: metrics[k] for k in ("species_known", "color_all_known", "unknown_rejection")}
    nav = " · ".join(f'<a href="#{esc(b.name)}">{esc(read(b / "result.json")["input_name"])}</a>' for b in books)
    nav += f' · <a href="#{BONUS_BOOK}">bonus book with eight drawn scenes</a>'
    page = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Firefly Garden · Results</title>
<style>
body{{margin:0;background:#f7f4ec;color:#223730;font:16px/1.55 system-ui,sans-serif}}
main{{max-width:1100px;margin:auto;padding:24px}}
h1{{font:700 30px Georgia,serif;margin:0 0 6px}} h2{{font:700 24px Georgia,serif;margin:0 0 12px}}
section,.box{{background:#fffdf7;border-radius:18px;padding:22px;margin:18px 0;box-shadow:0 8px 30px #22373010}}
a{{color:#2e5b49}} .muted{{color:#5b6d63;font-size:14px}}
.facts{{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:8px}}
.facts div{{background:#f1f5ee;border-radius:12px;padding:8px 12px}} .k{{display:block;font-size:12px;color:#5b6d63}} .v{{font-weight:700;font-size:18px}}
.pics{{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}}
figure{{margin:0;background:#f1f5ee;border-radius:12px;padding:8px;text-align:center}} img{{width:100%;height:220px;object-fit:contain}}
figcaption{{font-size:13px;color:#5b6d63}}
details{{border-top:1px solid #dfe6dc;padding:8px 0}} summary{{cursor:pointer;font-weight:700;padding:6px 0}}
ol{{list-style:none;padding:0;margin:8px 0}} li{{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:18px;align-items:center;margin:16px 0}}
li p{{margin:2px 0 8px;font-size:17px}} .say b{{color:#8d4c2d}}
.stage{{position:relative;aspect-ratio:3/2;border-radius:14px;overflow:hidden;background:#dfe6dc}}
.stage img{{position:absolute;height:auto}} .stage .bg{{inset:0;width:100%;height:100%;object-fit:cover}}
.stage .hero,.stage .friend{{width:50%;bottom:1%;filter:drop-shadow(0 4px 5px #22373040)}} .stage .hero{{left:3%}} .stage .friend{{right:2%}}
.pose{{position:absolute;left:8px;top:8px;background:#223730d9;color:#fff;font-size:12px;padding:2px 9px;border-radius:9px}}
video{{width:100%;border-radius:14px;background:#223730}}
@media(max-width:700px){{main{{padding:12px}} section,.box{{padding:14px}} li{{grid-template-columns:1fr;gap:8px}}}}
.clip{{display:flex;gap:10px;align-items:center;flex-wrap:wrap}} audio{{height:36px;max-width:100%}}
table{{border-collapse:collapse;width:100%;font-size:14px}} td,th{{border-bottom:1px solid #dfe6dc;padding:5px 8px;text-align:left}}
</style></head><body><main>
<h1>Firefly Garden · Results</h1>
<p>The brief's sample outputs for three photos: species and color, character image, the story in four languages
and audio for every page (English and Vietnamese required; French and Spanish included). The characters, stories and
checks are <b>live AI outputs</b> made through the ShopAIKey gateway in one command on 2026-12-17, nothing resumed; the voices are the free Edge service.
The garden backgrounds and garden friends are the app's own static artwork. Built by
<code>scripts/build_results_page.py</code> from the files in this folder; it opens offline.</p>
<p>{nav}</p>
<div class="box"><h2>Video: one live run, photo to finished book</h2>
<video controls preload="none" poster="../../docs/demo/firefly-demo.jpg" src="{VIDEO}"></video>
<p class="muted">2 min 57 s, sound on. A fourth book, made in the web app on 2026-12-17; what was sped up and redrawn is listed in
<a href="../../docs/DEMO.md">DEMO.md</a>.</p></div>
<div class="box"><b>Summary.</b> {len(books)} books · 8 pages × 4 languages each · {min(totals["counts"])}–{max(totals["counts"])}
English words per page · {totals["clips"]} audio clips · {totals["timed"]} words with measured timings.
Architecture: <a href="../../docs/ARCHITECTURE.pdf">ARCHITECTURE.pdf</a> · report: <a href="../../docs/RESULTS.md">RESULTS.md</a> ·
log of one full run: <a href="../../docs/evidence/full-run-2026-12-17/README.md">full run of 2026-12-17</a> (3 of 3 finished: the books shown here) ·
<a href="../../docs/evidence/full-run-2026-12-13/README.md">earlier full run</a> (1 of 3) ·
<a href="../../docs/evidence/successful-runs-2026-12-13/README.md">earlier books finished end to end</a> (separate runs).
<p class="muted">Page pictures of these three books are the reader's stage: the app's painted garden background and garden friend
(static artwork) with the generated character in front. "Own pose" marks pages whose pose the image API drew for that moment;
the other pages use the portrait. Only the bonus book at the end has a generated picture for every page.</p></div>
{"".join(sections)}
{bonus}
<div class="box"><h2>Part A: scan on the labeled test photos</h2>
<p>Species {m["species_known"]["correct"]}/{m["species_known"]["total"]} · color {m["color_all_known"]["correct"]}/{m["color_all_known"]["total"]}
· unknown rejected {m["unknown_rejection"]["correct"]}/{m["unknown_rejection"]["total"]} (live run; <a href="../../docs/evidence/scan/metrics.json">metrics.json</a>).
Ten photos is too few to predict a hidden test set.</p>
<table><tr><th>Photo</th><th>Expected</th><th>Predicted</th></tr>{scan_rows}</table></div>
</main></body></html>
"""
    out = LIVE / "index.html"
    out.write_text(page, encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)}: {len(books)} books, {totals['clips']} clips")


if __name__ == "__main__":
    main()
