"""Browser regression for the explicitly authored, zero-paid-request journey profile.

Run a server with FIREFLY_JOURNEY_CONFIG=config/demo-journey.json first.
This scripted regression uses installed Edge through Playwright.
"""

from __future__ import annotations

import argparse
import json
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent


def contrast(locator, background):
    return locator.evaluate("""(el, background) => {
        const luminance = color => {
            const channels = color.match(/[\\d.]+/g).slice(0, 3).map(Number);
            const linear = channels.map(value => {
                const s = value / 255;
                return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            });
            return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
        };
        const ink = luminance(getComputedStyle(el).color);
        const paper = luminance(getComputedStyle(el.closest(background)).backgroundColor);
        return (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05);
    }""", background)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://localhost:8140")
    parser.add_argument("--output", type=Path, default=Path(tempfile.gettempdir()) / "firefly-flow-ui")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf8")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            channel="msedge",
            headless=True,
            args=[
                "--use-fake-ui-for-media-stream",
                "--use-fake-device-for-media-stream",
            ],
        )
        check = browser.new_context()
        capability = check.request.get(args.url + "/api/journeys/capabilities").json()
        if capability.get("mode") != "demo" or not capability.get("ok"):
            raise RuntimeError("This check only runs against the explicitly labeled demo-journey profile")
        check.close()
        errors = []
        screenshots = []
        for device, width, height in [("desktop", 1440, 1000), ("mobile", 390, 844)]:
            context = browser.new_context(viewport={"width": width, "height": height}, permissions=["camera"])
            context.add_init_script("""if (!localStorage.getItem('firefly-sparks-v1')) {
                localStorage.setItem('firefly-sparks-v1',
                    JSON.stringify(Array.from({length: 33}, (_, i) => 'seed-' + i)));
            }""")
            page = context.new_page()
            created_requests = []
            page.on(
                "request",
                lambda r: (
                    created_requests.append(r.url)
                    if r.method == "POST" and r.url.endswith("/api/journeys")
                    else None
                ),
            )
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on(
                "console", lambda message: errors.append(message.text) if message.type == "error" else None
            )
            page.goto(args.url, wait_until="networkidle")
            assert "Firefly Garden" in page.title()
            assert page.locator("header.site-header").count() == 0
            assert page.locator("vite-error-overlay").count() == 0
            assert not page.evaluate("document.documentElement.scrollWidth > innerWidth")

            def shot(state):
                page.wait_for_timeout(250)
                page.evaluate("window.scrollTo({top: 0, left: 0, behavior: 'instant'})")
                page.wait_for_function("window.scrollY === 0")
                if state in {"landing", "naming", "ready", "unknown"}:
                    assert page.locator(".entry-brand").bounding_box()["y"] >= 0
                    if state != "landing":
                        assert page.locator(".entry-back").bounding_box()["y"] >= 0
                destination = args.output / f"{state}-{device}.png"
                page.screenshot(path=str(destination), full_page=True)
                screenshots.append(str(destination))

            shot("landing")
            page.get_by_role("button", name="Xem thử truyện mẫu", exact=True).click()
            page.get_by_role("button", name="Bật chế độ đọc trước giờ ngủ", exact=True).click()
            page.wait_for_function("document.querySelector('.garden-night-art')?.naturalWidth > 0")
            assert page.locator(".garden-fireflies .firefly-orb").count() == 10
            assert page.locator(".site-footer").count() == 0
            assert page.locator(".garden-world").evaluate("(el) => el.clientWidth === document.documentElement.clientWidth")
            shot("night-garden")
            page.get_by_role("button", name="Cài đặt", exact=True).click()
            settings = page.get_by_role("dialog", name="Cài đặt")
            expect(settings).to_be_visible()
            settings.get_by_role("checkbox", name="Phát lời hướng dẫn tự động").uncheck()
            settings.get_by_role("button", name="Dành cho phụ huynh").click()
            assert contrast(settings.locator(".upload-box strong"), ".upload-box") >= 4.5
            assert contrast(settings.locator(".photo-picker span").first, "label") >= 4.5
            assert contrast(settings.get_by_role("button", name="Đóng", exact=True), "button") >= 4.5
            settings.get_by_role("button", name="Đóng", exact=True).click()
            page.get_by_role("button", name="Nghe Đom Đóm", exact=True).click()
            expect(page.get_by_role("button", name="Dừng lời chào", exact=True)).to_be_visible()
            page.get_by_role("button", name="Dừng lời chào", exact=True).click()
            expect(page.get_by_role("button", name="Nghe lại", exact=True)).to_be_visible()
            page.get_by_role("button", name="Tủ sách", exact=True).click()
            expect(page.get_by_role("heading", name="Tạo cuốn truyện đầu tiên")).to_be_visible()
            assert page.locator(".story-card").count() == 0
            expect(page.locator(".memory-xp")).to_contain_text("33 XP")
            expect(page.locator(".memory-xp")).to_contain_text("Cấp 4")
            assert page.locator(".memory-xp progress").evaluate("(meter) => meter.value === 3 && meter.max === 10")
            page.get_by_role("group", name="Tủ sách").get_by_role("button", name="Thư viện").click()
            assert page.locator(".story-card img[src*='/api/books/book-']").count() == 0
            page.get_by_role("button", name="Bộ Sưu Tập Đom Đóm của Chó Bobo và Vịt Lulu", exact=True).click()
            prev = page.get_by_role("button", name="Cảnh trước", exact=True)
            next_page = page.get_by_role("button", name="Cảnh sau", exact=True)
            expect(prev).to_be_disabled()
            assert contrast(prev, "button") >= 4.5 and contrast(next_page, "button") >= 4.5
            next_page.click()
            expect(prev).to_be_enabled()
            assert contrast(prev, "button") >= 4.5
            prev.click()
            assert page.locator(".firefly-shell").evaluate("""el =>
                el.getBoundingClientRect().bottom >= innerHeight &&
                getComputedStyle(document.documentElement).backgroundColor === getComputedStyle(el).backgroundColor
            """)
            shot("night-reader")
            page.get_by_role("button", name="Tắt chế độ đọc trước giờ ngủ", exact=True).click()
            page.get_by_role("button", name="Vườn từ vựng", exact=True).click()
            expect(page.locator(".vocab-card")).to_have_count(3)
            page.get_by_role("combobox", name="Xem thêm bằng").select_option("en")
            expect(page.locator(".vocab-translation")).to_have_count(3)
            page.get_by_role("button", name="Nghe trong truyện", exact=True).first.click()
            page.wait_for_function("document.querySelector('audio[data-vocab]')?.currentTime > 0")
            assert "/audio/vi/" in page.locator("audio[data-vocab]").get_attribute("src")
            if device == "mobile":
                page.route(
                    "**/api/story-topics",
                    lambda route: route.fulfill(
                        status=200, content_type="text/html", body="Temporary proxy response"
                    ),
                    times=1,
                )
            page.get_by_role("button", name="Tạo truyện", exact=True).click()
            page.get_by_label("Tên của bé", exact=True).fill("Bông")
            page.get_by_role("button", name="7 tuổi", exact=True).click()
            if device == "desktop":
                page.get_by_role("button", name="Mở máy ảnh", exact=True).click()
                expect(page.get_by_role("dialog")).to_be_visible()
                page.wait_for_function("document.querySelector('video')?.videoWidth > 0")
                page.get_by_role("button", name="Chụp ảnh này", exact=True).click()
                expect(page.get_by_role("dialog")).not_to_be_visible()
            page.locator("input[type=file]").set_input_files(str(ROOT / "data/photos/dog-brown.jpg"))
            page.get_by_role("button", name="Tạo bạn thú của bé", exact=True).click()
            expect(page.get_by_role("heading", name="Bé muốn gọi bạn ấy là gì?", exact=True)).to_be_visible(
                timeout=30_000
            )
            assert page.locator("header.site-header").count() == 0
            expect(page.get_by_text("không phải kết quả AI trực tiếp", exact=False)).to_be_visible()
            if device == "mobile":
                expect(page.locator("#topic-help[role=alert]")).to_be_visible()
                expect(
                    page.get_by_role("button", name="Cùng bắt đầu chuyến phiêu lưu", exact=True)
                ).to_be_disabled()
                page.locator("#topic-help").get_by_role("button", name="Kiểm tra lại", exact=True).click()
                expect(page.get_by_label("Bé muốn khám phá điều gì?", exact=True)).to_be_enabled()
            shot("naming")
            job_id = page.evaluate("JSON.parse(localStorage.getItem('firefly-journey-v1'))")
            if device == "desktop":
                page.route(
                    "**/api/journeys/" + job_id,
                    lambda route: route.fulfill(
                        status=200, content_type="text/html", body="Temporary proxy response"
                    ),
                    times=1,
                )
                count = len(created_requests)
                page.reload(wait_until="networkidle")
                expect(
                    page.get_by_role("button", name="Tiếp tục cuốn sách đang tạo", exact=True)
                ).to_be_visible()
                page.get_by_role("button", name="Tiếp tục cuốn sách đang tạo", exact=True).click()
                expect(
                    page.get_by_role("heading", name="Bé muốn gọi bạn ấy là gì?", exact=True)
                ).to_be_visible()
                assert len(created_requests) == count
            page.get_by_label("Bé muốn khám phá điều gì?", exact=True).select_option("perseverance")
            page.get_by_label("Tên bạn thú", exact=True).fill("Bắp")
            page.get_by_role("button", name="Cùng bắt đầu chuyến phiêu lưu", exact=True).click()
            expect(page.get_by_role("heading", name="Một cuốn sách dành cho bé!", exact=True)).to_be_visible(
                timeout=30_000
            )
            shot("ready")
            if device == "desktop":
                previous_id = job_id
                page.get_by_role("button", name="Một chuyến phiêu lưu mới với bạn ấy", exact=True).click()
                expect(
                    page.get_by_role("heading", name="Bé muốn gọi bạn ấy là gì?", exact=True)
                ).to_be_visible(timeout=30_000)
                expect(page.get_by_label("Tên bạn thú", exact=True)).to_have_value("Bắp")
                job_id = page.evaluate("JSON.parse(localStorage.getItem('firefly-journey-v1'))")
                assert job_id != previous_id
                page.get_by_label("Bé muốn khám phá điều gì?", exact=True).select_option("curiosity")
                page.get_by_role("button", name="Cùng bắt đầu chuyến phiêu lưu", exact=True).click()
                expect(
                    page.get_by_role("heading", name="Một cuốn sách dành cho bé!", exact=True)
                ).to_be_visible(timeout=30_000)
            # Exercise a proxy returning HTML instead of JSON: opening failure must be visible and retryable.
            route_pattern = "**/api/books/book-" + job_id
            assert page.evaluate("JSON.parse(localStorage.getItem('firefly-journey-v1'))") == ""
            expect(page.locator(".entry-cover strong")).to_be_visible()
            page.route(
                route_pattern,
                lambda route: route.fulfill(
                    status=200, content_type="text/html", body="<html>Temporary proxy response</html>"
                ),
                times=1,
            )
            page.get_by_role("button", name="Đọc ngay", exact=True).click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("alert").get_by_role("button", name="Mở câu chuyện", exact=True).click()
            expect(page.locator(".reader-page")).to_be_visible(timeout=15_000)
            # Own output, even when two authored page beats match the registered demo.
            expect(page.locator('[data-presentation="runtime-artifact"]')).to_be_visible()
            expect(page.locator(f'.runtime-stage img[src="/api/books/book-{job_id}/files/character.png"]')).to_be_visible()
            page.get_by_role("button", name="Nghe truyện", exact=True).click()
            page.wait_for_function(
                "Array.from(document.querySelectorAll('audio')).some(a => !a.paused && a.currentTime > 0.3)"
            )
            page.get_by_role("button", name="Tạm dừng", exact=True).click()
            page.get_by_role("button", name="Cảnh sau", exact=True).click()
            expect(page.get_by_role("button", name="Cảnh trước", exact=True)).to_be_enabled()
            assert "Bắp" in page.locator("body").inner_text()
            assert not page.evaluate("document.documentElement.scrollWidth > innerWidth")
            shot("reader")
            # The same book remains named consistently through all story locales.
            for label in ["English", "Français", "Español", "Tiếng Việt"]:
                page.locator(".language-button").click()
                page.locator(".language-options").get_by_role("button", name=label, exact=True).click()
                assert "Bắp" in page.locator(".reader-page").inner_text()
            # Complete this same book, then reach and reopen it on the shelf without reloading.
            page.get_by_role("button", name="Cảnh 8", exact=True).click()
            page.get_by_role("button", name="Nghe truyện", exact=True).click()
            page.wait_for_function(
                "Array.from(document.querySelectorAll('audio')).some(a => !a.paused && a.currentTime > 0.15)"
            )
            page.get_by_role("slider", name="Nghe truyện", exact=True).press("End")
            expect(page.locator(".completion-art")).to_be_visible(timeout=15_000)
            page.locator(".completion-vocabulary").get_by_role("button", name="Vườn từ vựng", exact=True).click()
            expect(page.locator(".completion-vocabulary .vocabulary-garden")).to_be_visible()
            assert (
                page.locator(".completion-art img")
                .get_attribute("src")
                .startswith("/api/books/book-" + job_id)
            )
            assert "Bắp" in page.locator(".completion-art img").get_attribute("alt")
            shot("completion")
            page.locator(".completion-copy .button.primary").click()
            own_card = page.locator(f'[data-book-id="book-{job_id}"]')
            expect(own_card).to_be_visible()
            assert "Bắp" in own_card.inner_text()
            own_card.click()
            expect(page.locator(".reader-page")).to_be_visible()
            page.reload(wait_until="networkidle")
            expect(page.get_by_label("Tên của bé", exact=True)).to_have_value("Bông")
            expect(page.get_by_role("button", name="7 tuổi", exact=True)).to_have_attribute(
                "aria-pressed", "true"
            )
            expect(page.get_by_role("button", name="Đọc tiếp truyện của bé", exact=True)).to_be_visible()
            assert page.get_by_role("button", name="Tiếp tục cuốn sách đang tạo", exact=True).count() == 0
            assert page.locator("header.site-header").count() == 0
            # Unsupported inputs stop before naming/story and offer a new photo.
            page.locator("input[type=file]").set_input_files(str(ROOT / "data/photos/unknown-horse.jpg"))
            page.get_by_role("button", name="Tạo bạn thú của bé", exact=True).click()
            expect(page.get_by_role("heading", name="Một bạn thú từ phương xa!", exact=True)).to_be_visible(
                timeout=30_000
            )
            assert page.get_by_label("Tên bạn thú", exact=True).count() == 0
            shot("unknown")
            context.close()
        browser.close()
    assert not errors, errors
    report = {
        "result": "pass",
        "url": args.url,
        "browser": "Edge via Playwright",
        "viewports": ["1440x1000", "390x844"],
        "evidence_kind": "authored fixtures and local eSpeak, no live AI quality claim",
        "checks": [
            "standalone landing",
            "full-bleed night garden and ten fireflies",
            "manual guide playback while automatic guidance is off",
            "empty personal shelf, Library tab and preserved XP count with level progress",
            "night reader background, navigation arrows and adult panel contrast",
            "vocabulary cards, language comparison and recorded excerpt playback",
            "ready book cover and optional vocabulary after finishing",
            "camera capture",
            "file upload",
            "age/profile",
            "character/name gate",
            "own-character rendering",
            "real recorded playback and pause",
            "page navigation",
            "four locales",
            "completion own identity",
            "immediate bookshelf and reopen",
            "opening recovery",
            "returning reader",
            "topic catalog transient failure recovery",
            "saved job transient failure recovery without new creation",
            "another adventure with remembered source and name",
            "unknown rejection",
            "no horizontal overflow",
            "no runtime/console errors",
        ],
        "screenshots": screenshots,
        "console_errors": errors,
    }
    (args.output / "report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf8"
    )
    print(json.dumps(report, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
