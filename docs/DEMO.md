# Demo: video and results page

The brief accepts "a demo video (up to 5 minutes) or a results page". This project has both.

## Video

**[demo/firefly-demo.mp4](demo/firefly-demo.mp4)** (2 min 57 s, 1080p, sound on) shows the web app making one book on 2026-12-17: photo, 2.5D painting, 3D character, name and topic, story, translations, voices, then reading in Vietnamese, English, French and Spanish.

- The run is live (ShopAIKey gateway, `config/journey.json`), finished at the first try and took 11 min 55 s. The two waits are sped up, with the real clock on screen. The cost ledger records about $0.99.
- The reading part was recorded after the run. In between, the four-pose sheet was redrawn once (about $0.24): the first sheet gave only one usable pose because a second animal and thin frame lines were drawn into it. Both causes are fixed in `prompts/sprite.md` and `firefly/poses.py`. The narrator says this in the video.
- Pages 1, 3, 5 and 8 have their own pose; the other pages show the portrait. The garden backgrounds are the app's painted artwork, not drawn for this book.
- The dog photo was supplied by the candidate. The narrator is a synthetic Microsoft Edge voice (`en-US-BrianNeural`). The screen was recorded by a script; the story audio is the app's own files, placed at the moments the app played them.

This is one book, not a success rate. The latest three-photo run (3 of 3 complete) is reported in [evidence/full-run-2026-12-17](evidence/full-run-2026-12-17/README.md).

## Results page

**[samples/live/index.html](../samples/live/index.html)**

It is one static page for the brief's three sample photos (rabbit, cat and dog), with the video above and one bonus book. It needs no server, no key and no install: open the file in Chrome, Edge or Firefox. If a browser blocks local audio, serve the repository root with `python -m http.server 8000` and open http://localhost:8000/samples/live/index.html.

Everything on the page comes from the packaged files of each book. `python scripts/build_results_page.py` rebuilds the page from those files; nothing is typed in by hand. The three books are live AI outputs, made through the ShopAIKey gateway in one command on 2026-12-17 with nothing resumed ([log](evidence/full-run-2026-12-17/README.md)), not authored demo books. The garden backgrounds and garden friends behind them are the app's own static artwork.

### What the page shows

| On the page | Deliverable / part | Read from |
|---|---|---|
| Species, main color, confidence and the model's reason for each photo | Species and color (Part A) | `scan.json` |
| Input photo → photo-faithful 2.5D painting → 3D clay character, and the four-pose sheet | Character image (Part B, animation bonus) | `input.jpg`, `character-painted.png`, `character.png`, `sprites.png` |
| Main and supporting character, areas, English words per page | Story rules (Part C) | `stories/en.json`, `world.used.json` |
| A picture beside every page: the page's garden background, the generated character (in its own pose on four pages) and the garden friend, as in the app's reader | Context poses (Part B bonus) | `poses/`, `character-cutout.png`, `frontend/public/art/` |
| Bonus book with a generated picture for each of its eight pages | Scene illustrations (Part B bonus) | `photo-faithful-2_5d/illustrations/` |
| The full story in English, Vietnamese, French and Spanish, one section per language, with speakers marked | Story in 4 languages (Parts C, D) | `stories/*.json` |
| A player under every page in every language, with its length and number of timed words | Audio for each page, EN and VI required (Part E) | `audio-manifest.json`, `audio/<language>/page-NN.mp3` |
| Flags left for a human (for example a wording suggestion in a translation) | Self-check results (Parts C, D) | `result.json` |
| Part A scan on the ten labeled test photos | Scan results (Part A, Part G) | `docs/evidence/scan/metrics.json` |
| Links to the architecture PDF, the results report and the log of one full run | Part G and the other deliverables | `docs/` |

Each book also links to its own `viewer.html` (page-by-page reading with word highlighting), its step log `events.jsonl` and its review rounds in `quality/`.

## Optional: the interactive app

The local web app (`npm run dev`, then http://localhost:3000; see the README) shows the same kind of book with a camera or photo upload, the bookshelf, the reader and the adult inspector. “Explore” in the top bar shows one card per feature; a tap goes there and a card lights up once the feature has been used, so nothing is missed. Generating a new book there makes paid API calls. The books marked "demo" in the app are authored demo books, kept apart from the live samples.
