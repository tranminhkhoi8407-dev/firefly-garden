"""Exercise real browser playback and child/adult flows; no paid AI requests."""

from __future__ import annotations

import argparse
import json
import os
import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", help="Existing demo server; otherwise launch isolated server")
    args = parser.parse_args()
    target = ROOT / ".cache/ui"
    target.mkdir(parents=True, exist_ok=True)
    server = None
    if args.url:
        url = args.url
    else:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        url = f"http://127.0.0.1:{port}"
        env = {**os.environ, "FIREFLY_ADMIN_TOKEN": "", "PYTHONIOENCODING": "utf-8"}
        server = subprocess.Popen(
            [
                sys.executable,
                "-m",
                "firefly",
                "serve",
                "--port",
                str(port),
                "--output",
                str(ROOT / "outputs/ui-check"),
                "--config",
                str(ROOT / "config/demo.json"),
            ],
            cwd=ROOT,
            env=env,
            stdout=(target / "server.log").open("w", encoding="utf-8"),
            stderr=subprocess.STDOUT,
        )
        for _ in range(100):
            try:
                with urllib.request.urlopen(url + "/api/health", timeout=1):
                    break
            except OSError:
                if server.poll() is not None:
                    raise RuntimeError("UI server failed; see .cache/ui/server.log")
                time.sleep(0.1)
        else:
            raise RuntimeError("UI server not ready")
    failures = []
    try:
        with sync_playwright() as p:
            executable = next(
                (
                    str(path)
                    for path in [
                        Path("C:/Program Files/Google/Chrome/Application/chrome.exe"),
                        Path("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"),
                    ]
                    if path.exists()
                ),
                None,
            )
            browser = p.chromium.launch(
                headless=True, **({"executable_path": executable} if executable else {})
            )
            context = browser.new_context(viewport={"width": 1440, "height": 1000}, reduced_motion="reduce")
            page = context.new_page()
            page.on("pageerror", lambda error: failures.append(str(error)))
            page.goto(url)
            expect(page.locator("h1")).to_contain_text("Hôm nay, mình đi cùng ai?")
            assert page.locator(".garden-friend").count() == 5
            intro_link = page.get_by_role("button", name="Lời chào của Đom Đóm")
            intro_link.click()
            intro = page.get_by_role("dialog", name="Chào mừng đến khu vườn")
            expect(intro).to_be_visible()
            intro.get_by_role("button", name="Bỏ qua").click()
            expect(intro).to_be_hidden()
            intro_link.click()
            expect(intro).to_be_visible()
            intro.get_by_role("button", name="Bỏ qua").click()
            page.get_by_role("button", name="Chọn Thỏ Mimi", exact=True).click()
            expect(page.locator(".reader-page")).to_be_visible(timeout=90000)
            page.get_by_role("button", name="Nghe kể chuyện", exact=True).click()
            page.wait_for_function("document.querySelector('audio').currentTime > .2")
            assert page.locator(".read-word").count() > 15, "Text must tokenize into words"
            page.wait_for_function("document.querySelectorAll('.read-word.active').length > 0")
            page.screenshot(path=str(target / "reader-desktop.png"), full_page=True)
            page.evaluate(
                "document.querySelector('audio').currentTime = document.querySelector('audio').duration - .2"
            )
            page.wait_for_function(
                "document.querySelector('.page-counter').textContent.trim().startsWith('2')"
            )
            page.wait_for_function("!document.querySelector('audio').paused")
            page.get_by_role("button", name="Chọn ngôn ngữ truyện").click()
            page.get_by_role("button", name="English", exact=True).click()
            page.wait_for_function("document.querySelector('audio').paused")
            page.get_by_role("button", name="Trang 8", exact=True).click()
            page.get_by_role("button", name="Nghe kể chuyện", exact=True).click()
            page.wait_for_function(
                "document.querySelector('audio').duration > 0 && !document.querySelector('audio').paused"
            )
            page.evaluate(
                "document.querySelector('audio').currentTime = document.querySelector('audio').duration - .2"
            )
            expect(page.get_by_role("dialog", name="Một bông hoa vừa nở")).to_be_visible()
            page.get_by_role("button", name="Ghé khu vườn kỷ niệm", exact=True).click()
            assert page.locator(".memory-flower").count() == 1
            page.get_by_role("button", name="Về khu vườn", exact=True).first.click()
            page.get_by_role("button", name="Chọn ngôn ngữ truyện").click()
            page.get_by_role("button", name="Tiếng Việt", exact=True).click()
            page.screenshot(path=str(target / "home-desktop.png"), full_page=True)
            page.set_viewport_size({"width": 390, "height": 844})
            page.screenshot(path=str(target / "home-mobile.png"), full_page=True)
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            page.get_by_role("button", name="Chọn Chó Bobo", exact=True).click()
            expect(page.locator(".reader-page")).to_be_visible(timeout=90000)
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            page.screenshot(path=str(target / "reader-mobile.png"), full_page=True)
            page.get_by_role("button", name="Trang 4", exact=True).click()
            expect(page.locator(".story-stage.page-4")).to_be_visible()
            expect(page.locator(".scene-ribbon")).to_be_visible()
            page.screenshot(path=str(target / "r3-problem-mobile.png"), full_page=True)
            page.get_by_role("button", name="Trang 6", exact=True).click()
            expect(page.locator(".story-stage.page-6")).to_be_visible()
            action = page.get_by_role("button", name="Xem lại động tác của Pip", exact=True)
            expect(action).to_be_disabled()
            page.emulate_media(reduced_motion="no-preference")
            action.click()
            page.wait_for_function("document.querySelector('.scene-pip').src.endsWith('pip-action-2.webp')")
            page.get_by_role("button", name="Tạm dừng hoạt cảnh", exact=True).click()
            frame = page.locator(".scene-pip").get_attribute("src")
            page.wait_for_timeout(500)
            assert page.locator(".scene-pip").get_attribute("src") == frame
            page.emulate_media(reduced_motion="reduce")
            expect(action).to_be_disabled()
            assert page.locator(".scene-pip").get_attribute("src").endswith("pip-action-4.webp")
            page.screenshot(path=str(target / "r3-solution-mobile.png"), full_page=True)
            page.get_by_role("button", name="Xem cuốn sách", exact=True).click()
            expect(page.get_by_role("dialog", name="Thông tin cuốn sách")).to_be_visible()
            expect(page.locator(".fixture-notice").first).to_contain_text("soạn sẵn")
            assert not failures, failures
            browser.close()
        report = {
            "passed": True,
            "mode": "authored demo; zero paid API calls",
            "checks": [
                "immediate garden and all five accessible friends",
                "reopen and skip spoken introduction",
                "friend -> prepared-book readiness -> reader, no new AI generation",
                "recorded audio playback",
                "measured word highlight",
                "automatic page turn continuing playback",
                "language switch pauses previous audio",
                "completion flower persisted",
                "desktop 1440 and mobile 390 no horizontal overflow",
                "adult inspector accessible on mobile",
                "approved p4/p6 scenes integrated in actual reader",
                "four-frame performance pause and live reduced-motion static fallback",
                "no browser runtime errors",
            ],
            "screenshots": [
                "home-desktop.png",
                "home-mobile.png",
                "reader-desktop.png",
                "reader-mobile.png",
                "r3-problem-mobile.png",
                "r3-solution-mobile.png",
            ],
        }
        (target / "report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
        print(json.dumps(report, ensure_ascii=True, indent=2))
    finally:
        if server:
            server.terminate()
            server.wait(timeout=15)


if __name__ == "__main__":
    main()
