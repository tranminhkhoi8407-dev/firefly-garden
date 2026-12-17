# Firefly Garden · Đom Đóm

Photo of an animal → a character in that species and color → an eight-page story for children aged 5–7 in English, French, Spanish and Vietnamese → page-by-page audio read by a toy voice. One command runs the whole pipeline for a batch of photos. **Candidate:** Trần Minh Khôi. AI assistance is disclosed in [AI_TOOLS.md](AI_TOOLS.md).

**Demo video (2 min 57 s, with sound): [docs/demo/firefly-demo.mp4](docs/demo/firefly-demo.mp4).** One live run in the web app, from adding a photo to reading the finished book in four languages. If GitHub does not play it, use the download button on that page.

[![Photo, 2.5D painting and 3D character in the web app](docs/demo/firefly-demo.jpg)](docs/demo/firefly-demo.mp4)

## Quickstart: the one-command pipeline

Requires **Python 3.12** (3.11+ works for the core pipeline) and an OpenAI API key. Nothing else is downloaded for this path: no GPU, no YOLO weights, no Node.js.

macOS / Linux:

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.lock
cp .env.example .env            # then put your key in OPENAI_API_KEY=
python -m firefly run data/photos/rabbit-white.jpg data/photos/cat-orange.jpg data/photos/dog-brown.jpg
```

Windows (PowerShell):

```powershell
py -3.12 -m venv .venv; .venv\Scripts\Activate.ps1
pip install -r requirements.lock
if (!(Test-Path .env)) { Copy-Item .env.example .env }   # then put your key in OPENAI_API_KEY=
python -m firefly run data/photos/rabbit-white.jpg data/photos/cat-orange.jpg data/photos/dog-brown.jpg
```

A key from an OpenAI-compatible gateway also needs its base URL in `.env`, for example `OPENAI_BASE_URL=https://api.shopaikey.com/v1`; every client (text, images, realtime voice, web speech, doctor) uses it. Gateways name and price models differently, so also set `FIREFLY_MODELS=config/models/shopaikey.json` (model ids, per-call image price, and which review steps may use the cheaper checker model, applied on top of every profile). That gateway's speech routes answered 429/504 for this key, so the overlay narrates with free Microsoft Edge neural voices through `edge-tts` (no key, no cost): one fixed toy voice per language (`en-US-AnaNeural`, `vi-VN-HoaiMyNeural`, `fr-FR-EloiseNeural`, `es-ES-XimenaNeural`) and a second voice only for the supporting character's lines. The engine reports when each word is spoken, so the reader highlights words from measured timings without a Whisper download. `python scripts/smoke_gateway.py` makes one small paid call per capability before a whole book. `python -m firefly doctor --check-key` makes one free `GET /models` request, prints the effective API base, and lists which configured models the key can call (the key itself is never printed).

> **What has actually been run live.** Every live book, the sample outputs and the full-run log were made through the ShopAIKey gateway with `config/models/shopaikey.json`: `gpt-5.1` for the photo scan (the web app scans with local YOLO first), stories, translations and the portrait check, `gpt-4.1-mini` for back-translation and the pose-sheet and scene checks, `gpt-image-2.6-sunburst-1k` for pictures, and free Edge voices. The default profile with an official OpenAI key (`gpt-5.4-mini`, `gpt-image-2.6-sunburst`, `gpt-realtime-2.1-mini` voice) has **not been run end to end**: no official key was available. Its code paths are covered only by the offline tests with fake providers. With an official key, run `python -m firefly doctor --check-key` first (one free request) to see which configured models the key can call. If a default model is missing, the same gateway overlay file shows how to swap model ids without touching code.

The results page for the three sample photos is [samples/live/index.html](samples/live/index.html) (open it in a browser; see [docs/DEMO.md](docs/DEMO.md)). The log of one full three-photo run is in [docs/evidence/full-run-2026-12-17](docs/evidence/full-run-2026-12-17/README.md) (**3 of 3 finished** in one command, nothing resumed); the [earlier run of 2026-12-13](docs/evidence/full-run-2026-12-13/README.md) finished 1 of 3 and is kept; the results page shows the three books of the 2026-12-17 run; [three books that finished end to end](docs/evidence/successful-runs-2026-12-13/README.md) on 2026-12-13, from separate runs, are also listed with their logs. You can also pass a folder: `python -m firefly run data/photos`. The command first checks the key, packages and settings and stops before any paid request if something is missing. It prints progress for each photo and step, writes `outputs/live/run.log`, and exits with a summary.

| Output (per photo, `outputs/live/<photo-id>/`) | What it is |
|---|---|
| `scan.json` | Species and main color (or `unknown`), with the model's reason |
| `character-painted.png`, `character.png`, `sprites.png`, `character.gif`, `poses/` | Photo-faithful 2.5D painting, the 3D clay character made from it, a four-pose sheet drawn for four story pages, its GIF, and the poses cut out for the reader (`pose-frames.json` says which panels were used; an adult can turn a frame off in Settings → Explore & setup, saved in `pose-review.json`) |
| `stories/{en,fr-FR,es-ES,vi}.json` | Eight pages each; segments mark narration vs. character lines |
| `quality/`, `back-translation/` | Every draft, review and repair round; back-translation differences |
| `audio/<language>/page-NN.mp3` or `.wav`, `audio-manifest.json` | One file per page and language, linked to its text, duration and measured word timings |
| `events.jsonl`, `status.json`, `result.json` | Timestamped step log (every API and TTS call), status and flags |
| `viewer.html` | Standalone story viewer: language switch and per-page audio |

`batch-summary.json` in the output folder lists every photo with its status. A photo that fails (for example an unreadable file) does not stop the others. After the rest of the batch, the same command tries a failed photo again at its failed step, up to two more times (`batch_retries`), with a two-minute rest when a service was busy; the checks stay the same and earlier stops are kept under `earlier_failures`. A file that cannot be read, an unsupported animal or a rejected key is not tried again. A bonus step that cannot pass its review (pose sheet, scene image, a translation's semantic review) is recorded under `bonus_failures` instead of failing the photo; only a rule of the brief that is still broken after the repair rounds (for example a page over 40 words or a missing slogan) or a safety finding fails it. This project's own stricter rules (a slogan said once, two pages per story part, the planned area route, the same narration/dialogue split in translations; `PROJECT_RULES` in `firefly/validation.py`) still ask for a repair but only leave a flag.

**Settings** live in `config/` and keys only in `.env` (ignored by Git). The default profile is [`config/submission-lite.json`](config/submission-lite.json): vision-API scan, photo-faithful portrait and pose sheet, story topic chosen from each main character's own value, four text languages, EN/VI audio, no scene images (each page still gets an illustration prompt). Other profiles: `config/web.json` (local YOLO + eight 2.5D scene images per book), `config/all-bonuses.json` (FR/ES audio and word timing; needs `pip install -r requirements-alignment.lock`), `config/alternate-text.json` (different LLM, no code change).

**Resume.** Run the same command again after an interruption: finished steps are reused after their checksums are verified (`resume_hit` in `events.jsonl`). `--stop-after story` stops on purpose to demonstrate this.

**Cost.** About $0.35–0.6 per photo with the lite profile and $0.9–1.6 with `config/web.json` (estimates from this project's ledger). `outputs/budget-ledger.json` records a local estimate of every paid call; `python -m firefly budget` shows it and `--archive` starts a new one. There is no application spending ceiling: a book stops only when its content still breaks a rule after the bounded repairs (for example a page over 40 words). The provider's balance and dashboard are the billing authority, and `python -m firefly paid off` pauses all paid calls locally.

Other commands:

```bash
python -m firefly doctor                                  # check setup, no paid request
python -m firefly character duck:black turtle:white      # Part B: portraits for chosen pairs, no photo
python -m firefly character --all                        # all 25 species x color pairs + grid.png
python -m firefly evaluate                                # Part A accuracy on data/photos/manifest.json
python -m firefly run data/photos --config config/submission-scenes.json   # also draw a 2.5D scene per page (main + supporting friend)
python scripts/add_scenes.py outputs/live/<book> --dry-run  # add those scenes to a finished book; prints the image cost first
python -m pytest -q                                       # offline tests with fake providers
python scripts/verify_samples.py                          # check the packaged sample books and decode every clip, no paid request
```

## Inputs and how they were made

All inputs are in the repository; nothing is trained on the test photos.

- **World bible** [`config/world.json`](config/world.json), written for this project (original characters, no existing characters or artwork): the 5 species and 5 colors, one main character per species with name, slogan and skill, the five garden friends used as supporting characters, one location (the Firefly Garden) with five areas and a short description of each, every name in EN/FR/ES/VI, punctuation notes per language (`locale_rules`), banned words per language, and a pronunciation respelling of every character and area name for speech. Story topics are in [`config/story-topics.json`](config/story-topics.json); every prompt is in [`prompts/`](prompts/).
- **Test photos** [`data/photos/`](data/photos/): 10 photos collected from Wikimedia Commons under CC0, CC BY or CC BY-SA licenses and labeled by hand. Eight cover all 5 species and all 5 colors; two horses test `unknown`. [`manifest.json`](data/photos/manifest.json) records each photo's label, source page, author, license and any modification.

## Web app (optional)

The same pipeline also powers a local picture-book app (Node.js + Express + React/Vite) with a bookshelf, reader and adult area. It is not needed for the pipeline above. To try every feature, press **Explore** in the top bar (it shows how many have been tried, e.g. 3/12): one big picture card per feature for the child, a tap goes to the right place, and a card lights up with a star once the feature has really been used (kept in the browser only).

![Firefly Garden home page: the child types a name, picks an age and takes or chooses a photo of an animal friend](docs/screenshots/home-desktop.webp)

### Run the web app locally

Requires **Node.js 22.12+ within version 22, or Node.js 24+**, with npm. This checkout was checked with Node.js 24.15.0 on Windows. Python and Bun are not required to read the bundled demo books.

Open PowerShell in the repository root (the folder containing `server.ts` and `package.json`):

```powershell
cd path\to\Tran-Minh-Khoi   # the folder you cloned
npm ci
npm run dev
```

Open **http://localhost:3000**. Keep the terminal running. Stop the server with **Ctrl+C**. On later launches, only run `npm run dev`; repeat `npm ci` after dependency changes or on a fresh checkout.

The Express server serves both the API and Vite frontend on the same port. Install dependencies at the **repository root**, not inside `frontend/`. The root `package-lock.json` records the current complete app dependencies; `frontend/package-lock.json` and `bun.lock` are older import artifacts.

The first screen is a standalone landing, separate from the garden/reader header. Enter the child's name and age, choose/capture an animal photo, then select **Tạo bạn thú của bé**. New live work requires the worker and key described below. The generated character appears before the animal-name and topic form. Naming continues the same job into story, translations, scene illustrations and page audio. Returning visitors see their remembered profile and a read-again action. Completed jobs no longer leave a misleading resume button; interrupted work remains resumable.

Choose kindness, courage, curiosity, creativity or perseverance. Each new book has a stable premise, exactly two characters and eight scenes across two or three areas. **Một chuyến phiêu lưu mới với bạn ấy** reuses the same source and validated portrait, remembers the animal's name and allows a new topic. It creates a new book without replacing the old one.

The main submission repository also contains [three packaged live runs](docs/RESULTS.md) with their original evidence. The current web flow has a separate [one-photo personalized pilot](docs/evidence/live-pilot/README.md).

For a free preview, leave keys empty and choose **Xem thử truyện mẫu**. Prepared books are authored fixtures with recorded audio, not live AI recognition or generation evidence. The optional `demo-journey.json` profile exercises the complete name-gate UX with clearly labeled authored content and no paid requests.

The supporting characters are the five garden friends (`supporting_characters` in `config/world.json`; each has a name, slogan and skill and is the main character of its own species): a book pairs the photo animal with one friend of another species, chosen for the story topic (`helper_ids` in `config/story-topics.json`), and that friend's 3D art is the scene reference and the chat portrait, so no second character is drawn. Pip, Uma and Teo appear only in the authored demo books. The main portrait is drawn in two steps: a photo-faithful 2.5D painting (`config/painted-direction.json`), then the friends' matte-clay 3D style (`config/art-direction.json`), keeping the photo's coat colors and markings; the photo and the painting are sent with one garden friend of another species as a style-only reference, the waiting screen and page 1 show photo → painting → 3D, and a refused painting never stops the book, and the portrait check runs on gpt-5.1 (see `docs/evidence/style-test/`). In every book a child can tap either friend on the stage and the two of them chat in speech bubbles: authored demo books use their animated stage, generated books stand both friends in the area's painting (the portrait is cut out locally by `firefly/cutout.py` along its outline, no API; a cut-out that is not one clean shape keeps a cream card), or show round portrait buttons over a scene illustration, and while the story is read aloud the friends talk in turn by themselves, and use the page's own dialogue lines. The reader plays a recording only when its manifest text matches the displayed page, and highlights the word being spoken from the manifest's measured timings. Every bookshelf book, including the authored demo books, now uses the same Edge toy voice per language (`python scripts/revoice_library.py <book folders>` re-voices a book without changing its text); the earlier eSpeak fixture voice was removed. Demo books stay labeled as authored, not scored AI runs. A missing recording may use an installed browser voice; this is not provider TTS or timing evidence. Reading never auto-generates paid segment speech. The web journey uses `config/journey.json` (no new scene images) and reads the child's own language first: as soon as that language has its text and voice, the waiting screen offers **Read now** and the open book gains the other languages as they finish; page narration runs three pages at a time. New web books include recorded EN/VI audio; the full bonus profile also creates FR/ES recordings and measured word timings.

## Run a production build locally

```powershell
npm run build
npm start
```

Open the same **http://localhost:3000**. `npm start` works in PowerShell, cmd and macOS/Linux shells. Rebuild after editing the frontend. If a build is missing, the server reports the required command instead of serving an empty site.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `'tsx' is not recognized` or a missing package | Run `npm ci` at the repository root, then `npm run dev`. |
| `npm ci` reports `EPERM` on `esbuild.exe` | Stop the running development server with Ctrl+C before reinstalling dependencies, then run `npm ci` again. |
| `npm ci` cannot find `package.json` or a matching lockfile | Check that the terminal is in the root folder containing `server.ts`, then update to this revision. |
| PowerShell blocks `npm.ps1` | Use `npm.cmd ci` and `npm.cmd run dev` (or `npm.cmd start` for a built app). |
| `node` / `npm` is not recognized | Install the required Node.js version and reopen the terminal. |
| `NODE_ENV` is not recognized | Use this revision's `npm start`; the production launcher sets the variable inside Node. |
| Port 3000 is already in use | Stop the previous server with Ctrl+C, or use another port as shown below. |
| `Frontend build not found` | Run `npm run build` before `npm start`, or use `npm run dev`. |
| `firefly` module or worker dependencies not found | Start the website with root npm commands; run `python scripts/setup_worker.py` to install the Python generation worker. |

Choose another port in PowerShell:

```powershell
$env:PORT = "3001"
npm run dev
```

Then open **http://localhost:3001**. For a built app, use `npm start` in place of `npm run dev`. `Remove-Item Env:PORT` restores the default for subsequent launches in that terminal.

## Verify this checkout

```powershell
npm run lint
npm run build
npm test
.venv\Scripts\python.exe -m pytest -q
.venv\Scripts\python.exe -m ruff check firefly tests scripts/setup_worker.py scripts/check_flow.py
```

`lint` checks server and frontend TypeScript. `build` produces `frontend/dist/`. The Node startup tests launch development and production servers on temporary ports, check the homepage and Voice Studio, submit an offline demo job, load its four-language book and fetch a real audio file. They use temporary output folders and empty provider keys. They also check the name gate, duplicate-request protection and per-book names; frontend identity tests prevent stock art from replacing a new character. Build before running the tests.

Useful pages:

- Main app: http://localhost:3000/
- Voice auditions: http://localhost:3000/voice-studio.html
- Recorded voice references: http://localhost:3000/voices.html
- Server health and capability flags: http://localhost:3000/api/health

## Optional API configuration and current limits

No `.env` is required for prepared demo playback. For live creation, set `OPENAI_API_KEY` locally in `.env`; the adult setup panel shows prerequisite errors without exposing keys. To configure optional live adapters, copy the template once and edit it locally:

```powershell
if (!(Test-Path -LiteralPath .env)) { Copy-Item .env.example .env }
```

Do not overwrite an existing `.env`. Restart the server after changing environment variables. Keys are read by the server and must never be committed or put in frontend code. `.env` and runtime output folders are ignored by Git.

Install the worker with Python 3.11+ (verified with 3.12 on Windows):

```powershell
python scripts/setup_worker.py
```

This creates `.venv` if needed, installs pinned runtime/CPU YOLO packages and downloads weights into `outputs/.cache/models/`. It makes no paid API call. Doctor still reports a missing key until you set `OPENAI_API_KEY` locally. `npm run dev` remains the web launch command.

New web journeys use `config/web.json`: local YOLO plus reference-photo appearance review, OpenAI image editing, bounded story/translation review, four story-driven pose frames, eight two-reference scene illustrations, and cached EN/VI page audio. New portraits and scenes use soft 2.5D book art; visible nose, coat patches and ear details come from the photo. Invented main-animal accessories fail review. The worker pauses after character generation so the child can name the animal and choose a topic. `/api/journeys/capabilities` checks prerequisites without paid requests. [Identity and scene pipeline](docs/IMAGE-PIPELINE.md) explains checks, cache reuse and limits.

This fuller profile makes more image calls than the earlier pilot. Every job is recorded in the shared cost ledger. A failed identity/scene check stops after bounded repairs and preserves its files for review. Restart the Node server after pulling backend changes; `tsx server.ts` does not watch the server automatically.

**Pausing paid calls.** Creating an empty `outputs/paid-api-paused.flag` (ignored by Git) or setting `FIREFLY_PAID_API_PAUSED=1` blocks every provider call; existing books, images and recorded audio keep working. Delete the flag to resume generation.

The new [photo-faithful 2.5D evidence](docs/evidence/2_5d-20261212/README.md) includes a complete live book already packaged for reading without API credit. Open **Xem thử truyện mẫu**, then **Tủ sách của bé**, and choose **Chó Bông và Chuột Teo khám phá tiếng gõ nhẹ**. It has eight scene images, four text languages and recorded EN/VI audio.

The startup log's `mode: demo` describes the prepared-book service. New photo journeys independently use the live web profile unless `FIREFLY_JOURNEY_CONFIG` selects a demo profile; check the adult setup panel for that journey capability.

The full CLI uses the same pipeline without the interactive naming pause:

```powershell
.venv\Scripts\python.exe -m firefly run data/photos/rabbit-white.jpg data/photos/cat-orange.jpg data/photos/dog-brown.jpg --config config/web.json
```

A user-authorized one-photo live pilot completed with the animal named Bắp, four eight-page story languages and 16 EN/VI recordings. Its shared application estimate including debugging/retries was about **$0.55**; this is not an expected per-book price or a provider invoice. See [actual evidence and samples](docs/evidence/live-pilot/verification.json) and [limits](docs/FLOW-REBUILD.md).

CLI runs use canonical names; personalized web runs save a per-book name list. Repeating the same CLI command resumes verified checkpoints. The free fixture journey profile `config/demo-journey.json` is for explicitly labeled offline UX testing only; select it through `FIREFLY_JOURNEY_CONFIG`. It is not AI quality evidence. Leave `FIREFLY_CONFIG` unset to keep prepared books available in the app.

The primary creation flow uses local YOLO plus an OpenAI reference-image review. The older `/api/scan` adapter can still invoke Gemini when `GEMINI_API_KEY` is configured; use empty keys when testing prepared books. Voice auditions also require provider credentials and explicit confirmation. Provider billing remains authoritative; keep existing ledgers, checkpoints and audio caches so reruns reuse paid work.


## Reproduce the free browser flow check

Use a separate PowerShell terminal for this explicitly authored test profile:

```powershell
$env:PORT = "8140"
$env:FIREFLY_JOURNEY_CONFIG = "config/demo-journey.json"
$env:FIREFLY_OUTPUT = "outputs/flow-review"
npm run build
npm start
```

Then run in another terminal:

```powershell
.venv\Scripts\python.exe scripts/check_flow.py --url http://localhost:8140
```

The script refuses live profiles. It checks desktop/mobile entry, camera capture, upload, naming/topics, actual eSpeak playback/pause, own-book imagery, locale changes, unknown rejection, the returning profile, another adventure, and recovery from transient topic/saved-job lookup failures. Screenshots/report go to the OS temp folder. Browser plugin was unavailable, so the check uses installed Edge via Playwright. Stop the review server, then remove `FIREFLY_JOURNEY_CONFIG`, `FIREFLY_OUTPUT` and `PORT` from that terminal to restore defaults.

To check the packaged live book without generating anything, run `.venv\Scripts\python.exe scripts/check_live_book.py --url http://localhost:3000`. It blocks browser mutations and checks the eight existing images, language changes, EN/VI playback and mobile layout. It does not assess new AI accuracy or charge a provider.

For all optional bonus paths, use `config/web-all-bonuses.json` through `FIREFLY_JOURNEY_CONFIG` (or CLI `--config`). First install `requirements-alignment.lock` and run `python -m firefly doctor --config config/web-all-bonuses.json --prepare-alignment`. This can download local alignment weights. It enables four-language audio, measured timing and reference sprites; it spends more per book. Try one photo and review identity/pronunciation before any batch. A configured bonus is not proof of live quality or earned points.

### Refresh the bookshelf books

`scripts/rebuild_library.py` regenerates the bookshelf's live books with the current photo-faithful 2.5D pipeline and replaces older-style books for the same photos (they are moved to `samples/archive/`, not deleted):

```powershell
.venv\Scripts\python.exe scripts/rebuild_library.py --dry-run          # plan and cost estimate only
.venv\Scripts\python.exe scripts/rebuild_library.py                    # rabbit, cat, dog with 2.5D scenes
.venv\Scripts\python.exe scripts/rebuild_library.py --species rabbit cat dog duck turtle --profile lite
```

Each animal gets its own topic (Mimi: courage, Nori: curiosity, Bobo: kindness, Lulu: creativity, Tilo: perseverance), so the books differ in supporting friend and route. Restart `npm run dev` afterwards.

### Garden greetings in the storyteller voice

Tapping a friend plays its real call (rabbit, cat, dog, duck; Tilo the turtle has none), then "Chào <child name>!" and a short greeting in the same narrator voice as "Lời chào của Đom Đóm". The greeting texts live in `FRIEND_GREETINGS` in `frontend/src/i18n.ts`; each ends with the friend's story slogan. Call recordings are in `data/sounds/` ([sources](data/sounds/README.md)).

```powershell
.venv\Scripts\python.exe scripts/prepare_greetings.py --calls-only   # calls only, no paid request
.venv\Scripts\python.exe scripts/prepare_greetings.py --dry-run
.venv\Scripts\python.exe scripts/prepare_greetings.py                # six short recordings
```

The child's name is spoken through `/api/tts/speak` with the same voice and cached per name, so it needs the API (not paused); otherwise the recorded "Chào bé!" plays. The call and the greeting always play; until the greetings are recorded, the page falls back to the browser's Vietnamese voice.

## Project layout and evidence

```text
server.ts          Express API, prepared demo jobs, optional scan/voice adapters
scripts/start.mjs  Cross-platform production launcher
firefly/           Shared Python pipeline, providers, validation, worker and CLI
journeys.ts        Queued web journeys and the character-name continuation
frontend/          React/TypeScript garden, reader, adult area and Voice Studio
config/            World, languages, voices and provider profiles
prompts/           Retained generation/review prompts
samples/demo/      Authored demo story JSON and artwork, voiced with the Edge toy voices
public/            Additional imported assets
data/photos/       Labeled source photos and provenance
tests/             Node startup and demo API smoke tests
docs/              Requirements, architecture, historical results and art evidence
```

The [acceptance map](docs/REQUIREMENTS.md) includes the original core and bonus requirements. The current submission documents are the [architecture PDF](docs/ARCHITECTURE.pdf) (source and diagram notes in [ARCHITECTURE.md](docs/ARCHITECTURE.md)), the [results report](docs/RESULTS.md), the [results page](samples/live/index.html) and the [demo guide](docs/DEMO.md). [Status](docs/STATUS.md), the [compatibility audit](docs/COMPATIBILITY-AUDIT.md) and [FLOW-REBUILD.md](docs/FLOW-REBUILD.md) are dated records of earlier stages.

The [R3 report](docs/r3/REPORT.md) distinguishes prepared presentation artwork from runtime AI outputs. [R4A Voice Studio](docs/r4a/README.md) and the [Voice Bible](VOICE-BIBLE.md) describe recorded references and voice casting. Ungenerated candidates remain labeled. No unexecuted API call, fabricated timing, fixture lookup or unmeasured score should be presented as live evidence.

Development uses the candidate's verified Git identity and preserves the recruiter's initial commit, with AI assistance disclosed in [AI_TOOLS.md](AI_TOOLS.md).
