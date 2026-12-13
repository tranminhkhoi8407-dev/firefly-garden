"""Read-only smoke check of a completed eight-illustration book. All browser mutations are blocked."""

import argparse
import json
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

sys.stdout.reconfigure(encoding="utf8")
parser = argparse.ArgumentParser()
parser.add_argument("--url", default="http://localhost:3000")
parser.add_argument("--book", default="sample-book-c7058d59ff14ba174c593143")
parser.add_argument("--output", type=Path, default=Path(tempfile.gettempdir()) / "firefly-live-2_5d")
args = parser.parse_args()
base = args.url.rstrip("/")
ident = args.book
out = args.output
out.mkdir(parents=True, exist_ok=True)
errors = []
mutations = []
shots = []
with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", headless=True)
    for label, w, h in [("desktop", 1440, 1000), ("mobile", 390, 844)]:
        context = browser.new_context(viewport={"width": w, "height": h})
        context.add_init_script(
            'localStorage.setItem("firefly-last-book-v1", ' + json.dumps(json.dumps(ident)) + ")"
        )
        page = context.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))

        def block(route):
            if route.request.method not in ["GET", "HEAD", "OPTIONS"]:
                mutations.append(route.request.url)
                route.abort()
            else:
                route.continue_()

        page.route("**/*", block)
        data = context.request.get(base + "/api/books/" + ident).json()
        assert data["result"]["status"] == "complete" and len(data["result"]["illustrations"]) == 8
        assert data["result"].get("topic", {}).get("id")
        page.goto(base, wait_until="networkidle")
        page.get_by_role("button", name="Đọc tiếp truyện của bé", exact=True).click()
        expect(page.locator(".reader-page")).to_be_visible()
        for lang in ["en", "vi"]:
            page.locator(".language-button").click()
            page.locator(".language-options").get_by_role(
                "button", name="English" if lang == "en" else "Tiếng Việt", exact=True
            ).click()
            listen = "Listen to the story" if lang == "en" else "Nghe truyện"
            pause = "Pause" if lang == "en" else "Tạm dừng"
            page.get_by_role("button", name=listen, exact=True).click()
            page.wait_for_function(
                "Array.from(document.querySelectorAll('audio')).some(a=>!a.paused && a.currentTime > 0.3)"
            )
            assert "/api/books/" + ident + "/files/" in page.evaluate(
                "Array.from(document.querySelectorAll('audio')).find(a=>!a.paused).src"
            )
            page.get_by_role("button", name=pause, exact=True).click()
        for n in range(1, 9):
            stage = page.locator(".runtime-stage.runtime-scene")
            expect(stage).to_have_attribute("data-scene-page", str(n))
            img = stage.locator("img[src*='/files/illustrations/']")
            expect(img).to_have_attribute("src", f"/api/books/{ident}/files/illustrations/page-{n}.png")
            page.wait_for_function(
                "document.querySelector('.runtime-scene img')?.complete && document.querySelector('.runtime-scene img').naturalWidth > 0"
            )
            assert not page.evaluate("document.documentElement.scrollWidth > innerWidth")
            if n in [1, 5]:
                page.wait_for_timeout(300)
                target = out / f"page-{n}-{label}.png"
                page.screenshot(path=str(target), full_page=True)
                shots.append(str(target))
            if n < 8:
                page.get_by_role("button", name="Cảnh sau", exact=True).click()
        for lang in ["fr-FR", "es-ES"]:
            page.locator(".language-button").click()
            page.locator(".language-options").get_by_role(
                "button", name="Français" if lang == "fr-FR" else "Español", exact=True
            ).click()
            assert page.locator(".runtime-scene").count() == 1
        context.close()
    browser.close()
assert not errors and not mutations, (errors, mutations)
report = {
    "result": "pass",
    "scope": "Read-only actual live book, two-reference eight scenes, real EN/VI playback; no new generation",
    "browser": "Edge via Playwright",
    "viewports": ["1440x1000", "390x844"],
    "pages_checked": 8,
    "locales_checked": ["en", "vi", "fr-FR", "es-ES"],
    "playback_checked": ["en", "vi"],
    "screenshots": shots,
    "page_errors": errors,
    "mutation_requests": mutations,
}
(out / "report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")
print(json.dumps(report))
