"""Print the editable two-page architecture HTML using a real browser."""

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


def main():
    with sync_playwright() as p:
        candidates = [
            Path("C:/Program Files/Google/Chrome/Application/chrome.exe"),
            Path("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"),
        ]
        executable = next((str(path) for path in candidates if path.exists()), None)
        browser = p.chromium.launch(headless=True, **({"executable_path": executable} if executable else {}))
        page = browser.new_page()
        page.goto((ROOT / "docs/ARCHITECTURE.html").as_uri())
        page.emulate_media(media="print")
        fits = page.evaluate("""Array.from(document.querySelectorAll('.sheet')).map(sheet => {
            const footer = sheet.querySelector('.footer').getBoundingClientRect();
            const bottom = Math.max(...Array.from(sheet.children).filter(el => !el.classList.contains('footer')).map(el => el.getBoundingClientRect().bottom));
            return bottom < footer.top - 8;
        })""")
        if not all(fits):
            raise RuntimeError(f"Architecture content overlaps the footer: {fits}")
        page.pdf(
            path=str(ROOT / "docs/ARCHITECTURE.pdf"),
            format="A4",
            print_background=True,
            prefer_css_page_size=True,
        )
        browser.close()
    print("Created docs/ARCHITECTURE.pdf from its editable HTML source.")


if __name__ == "__main__":
    main()
