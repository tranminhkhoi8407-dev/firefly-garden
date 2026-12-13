# Demo: the results page

The brief accepts "a demo video (up to 5 minutes) or a results page". This project submits a **results page**, not a video:

**[samples/live/index.html](../samples/live/index.html)**

It is one static page for the brief's three sample photos (rabbit, cat and dog). It needs no server, no key and no install: open the file in Chrome, Edge or Firefox. If a browser blocks local audio, serve the repository root with `python -m http.server 8000` and open http://localhost:8000/samples/live/index.html.

Everything on the page comes from the packaged files of each book. `python scripts/build_results_page.py` rebuilds the page from those files; nothing is typed in by hand. The three books are live AI outputs made through the ShopAIKey gateway and finished by resuming, not authored demo books.

## What the page shows

| On the page | Deliverable / part | Read from |
|---|---|---|
| Species, main color, confidence and the model's reason for each photo | Species and color (Part A) | `scan.json` |
| Input photo → photo-faithful 2.5D painting → 3D clay character, and the four-pose sheet | Character image (Part B, animation bonus) | `input.jpg`, `character-painted.png`, `character.png`, `sprites.png` |
| Main and supporting character, areas, English words per page | Story rules (Part C) | `stories/en.json`, `world.used.json` |
| The full story in English, Vietnamese, French and Spanish, one section per language, with speakers marked | Story in 4 languages (Parts C, D) | `stories/*.json` |
| A player under every page in every language, with its length and number of timed words | Audio for each page, EN and VI required (Part E) | `audio-manifest.json`, `audio/<language>/page-NN.mp3` |
| Flags left for a human (for example a French review finding) | Self-check results (Parts C, D) | `result.json` |
| Part A scan on the ten labeled test photos | Scan results (Part A, Part G) | `docs/evidence/scan/metrics.json` |
| Links to the architecture PDF, the results report and the log of one full run | Part G and the other deliverables | `docs/` |

Each book also links to its own `viewer.html` (page-by-page reading with word highlighting), its step log `events.jsonl` and its review rounds in `quality/`.

## Optional: the interactive app

The local web app (`npm run dev`, then http://localhost:3000; see the README) shows the same kind of book with a camera or photo upload, the bookshelf, the reader and the adult inspector. Settings → Explore & setup → “Explore Firefly Garden” lists every feature with a “Try it” button and ticks what has been used, so nothing is missed. Generating a new book there makes paid API calls. The books marked "demo" in the app are authored demo books, kept apart from the live samples.
