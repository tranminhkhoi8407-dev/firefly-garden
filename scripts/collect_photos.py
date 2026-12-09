import asyncio
import hashlib
import json
import re
from pathlib import Path

import httpx

items = [
    ("rabbit-white", "Adorable-animal-baby-160933.jpg", "rabbit", "white", True),
    ("rabbit-brown", "Oryctolagus cuniculus Tasmania 2.jpg", "rabbit", "brown", False),
    ("cat-orange", "Orange cat sitting at a window.jpg", "cat", "orange", True),
    ("cat-black", "Black cat curled up on a sofa in Newcastle upon Tyne, UK.jpg", "cat", "black", False),
    ("dog-brown", "Brown street dog 01.jpg", "dog", "brown", True),
    ("duck-yellow", "Duckling Resting.jpg", "duck", "yellow", True),
    ("duck-yellow-2", "A cheerful yellow duckling.jpg", "duck", "yellow", False),
    ("turtle-brown", "A common tortoise in Cappadocia, Turkey, May, 2015.jpg", "turtle", "brown", True),
    ("unknown-horse", "Kencot grazing horse West Oxfordshire England 01.jpg", "unknown", None, False),
    ("unknown-horse-2", "2009-06-16 Pullman City 08.jpg", "unknown", None, False),
]


async def main():
    root = Path("data/photos")
    root.mkdir(parents=True, exist_ok=True)
    rows = []
    async with httpx.AsyncClient(
        timeout=70,
        follow_redirects=True,
        headers={
            "User-Agent": "FireflyGarden/0.1 (https://github.com/AI-Engineer-Intern/Tran-Minh-Khoi; educational photo attribution)"
        },
    ) as client:
        for ident, title, species, color, picker in items:
            for attempt in range(3):
                try:
                    response = await client.get(
                        "https://commons.wikimedia.org/w/api.php",
                        params={
                            "action": "query",
                            "titles": "File:" + title,
                            "prop": "imageinfo",
                            "iiprop": "url|extmetadata",
                            "iiurlwidth": 640,
                            "format": "json",
                        },
                    )
                    response.raise_for_status()
                    page = next(iter(response.json()["query"]["pages"].values()))
                    info = page["imageinfo"][0]
                    meta = info["extmetadata"]
                    license = meta.get("LicenseShortName", {}).get("value", "")
                    if not any(x in license for x in ["CC BY", "CC0", "Public domain"]):
                        raise ValueError("Unsupported license: " + license)
                    url = info.get("thumburl", info["url"])
                    image = await client.get(url)
                    image.raise_for_status()
                    raw = image.content
                    import io

                    from PIL import Image

                    Image.open(io.BytesIO(raw)).verify()
                    (root / (ident + ".jpg")).write_bytes(raw)

                    def clean(s):
                        return re.sub("<[^>]+>", "", s)

                    rows.append(
                        {
                            "id": ident,
                            "file": ident + ".jpg",
                            "species": species,
                            "color": color,
                            "main_id": {
                                "rabbit": "mimi",
                                "cat": "nori",
                                "dog": "bobo",
                                "duck": "lulu",
                                "turtle": "tilo",
                            }.get(species),
                            "split": "test",
                            "show_in_picker": picker,
                            "sha256": hashlib.sha256(raw).hexdigest(),
                            "source": info["descriptionurl"],
                            "download_url": url,
                            "author": clean(meta.get("Artist", {}).get("value", "")),
                            "license": license,
                            "license_url": meta.get("LicenseUrl", {}).get("value", ""),
                            "ambiguous_color": ident == "turtle-brown",
                            "label_status": "visually reviewed in the original workspace",
                            "modifications": "Wikimedia-served thumbnail; no additional image changes",
                        }
                    )
                    print("Saved", ident, len(raw), flush=True)
                    break
                except Exception as exc:
                    if attempt == 2:
                        raise
                    print("Retry", ident, type(exc).__name__, flush=True)
                    await asyncio.sleep(1)
    (root / "manifest.json").write_text(
        json.dumps(
            {
                "notes": "Small hand-labeled test set. No training. Live scan never reads these labels; demo SHA lookup is fixture-only. Initial confidence threshold is uncalibrated.",
                "images": rows,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    asyncio.run(main())
