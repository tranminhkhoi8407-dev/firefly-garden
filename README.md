# Firefly Garden · Đom Đóm

A picture-book garden for children aged 5–7: turn an animal photo into a character, name it, then read its own adventure in four languages and listen page by page. Prepared demos are also available. **Candidate:** Trần Minh Khôi. AI assistance is disclosed in [AI_TOOLS.md](AI_TOOLS.md).

This checkout runs **Node.js + Express + React/Vite**, with a restored **Python worker** for photo-to-book generation. The Node server remains the web entry point. The worker is optional for reading prepared demos; install it below to create new characters and stories. Older evidence documents may describe a different UI or runtime; see [the current rebuild notes](docs/FLOW-REBUILD.md).

![Firefly Garden](docs/screenshots/home-desktop.webp)

## Chạy trên Windows / Run locally

Requires **Node.js 22.12+ within version 22, or Node.js 24+**, with npm. This checkout was checked with Node.js 24.15.0 on Windows. Python and Bun are not required to read the bundled demo books.

Open PowerShell in the repository root (the folder containing `server.ts` and `package.json`):

```powershell
cd C:\Users\Admin\Desktop\Tran-Minh-Khoi
npm ci
npm run dev
```

Open **http://localhost:3000**. Keep the terminal running. Stop the server with **Ctrl+C**. On later launches, only run `npm run dev`; repeat `npm ci` after dependency changes or on a fresh checkout.

The Express server serves both the API and Vite frontend on the same port. Install dependencies at the **repository root**, not inside `frontend/`. The root `package-lock.json` records the current complete app dependencies; `frontend/package-lock.json` and `bun.lock` are older import artifacts.

The first screen is a standalone landing, separate from the garden/reader header. Enter the child's name and age, choose/capture an animal photo, then select **Tạo bạn thú của bé**. New live work requires the worker and key described below. The generated character appears before the animal-name and topic form. Naming continues the same job into story, translations, scene illustrations and page audio. Returning visitors see their remembered profile and a read-again action. Completed jobs no longer leave a misleading resume button; interrupted work remains resumable.

Choose kindness, courage, curiosity, creativity or perseverance. Each new book has a stable premise, exactly two characters and eight scenes across two or three areas. **Một chuyến phiêu lưu mới với bạn ấy** reuses the same source and validated portrait, remembers the animal's name and allows a new topic. It creates a new book without replacing the old one.

The main submission repository also contains [three packaged live runs](docs/RESULTS.md) with their original evidence. The current web flow has a separate [one-photo personalized pilot](docs/evidence/live-pilot/README.md).

For a free preview, leave keys empty and choose **Xem thử truyện mẫu**. Prepared books are authored fixtures with recorded audio, not live AI recognition or generation evidence. The optional `demo-journey.json` profile exercises the complete name-gate UX with clearly labeled authored content and no paid requests.

The reader plays a recording only when its manifest text matches the displayed page. Authored eSpeak recordings are labeled. A missing recording may use an installed browser voice; this is not provider TTS or timing evidence. Reading never auto-generates paid segment speech. New web books include recorded EN/VI audio; the full bonus profile also creates FR/ES recordings and measured word timings.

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

This fuller profile makes more image calls than the earlier pilot. All jobs share the existing estimated $4 application ceiling. A failed identity/scene check stops after bounded repairs and preserves its files for review. Restart the Node server after pulling backend changes; `tsx server.ts` does not watch the server automatically.

**Local paid generation is currently paused at the user's request (2026-12-12, provider balance shown: $0.06).** The ignored `outputs/paid-api-paused.flag` blocks new provider calls; `FIREFLY_PAID_API_PAUSED=1` also enables the pause. Keep the flag while credit is unavailable. Existing books, image files and recorded page audio still work. The ledger is an estimate, not the provider balance or invoice. A paused Doctor result is expected and makes no paid request.

The new [photo-faithful 2.5D evidence](docs/evidence/2_5d-20261212/README.md) includes a complete live book already packaged for reading without API credit. Open **Xem thử truyện mẫu**, then **Tủ sách của bé**, and choose **Chó Bông và Chuột Teo khám phá tiếng gõ nhẹ**. It has eight scene images, four text languages and recorded EN/VI audio.

The startup log's `mode: demo` describes the prepared-book service. New photo journeys independently use the live web profile unless `FIREFLY_JOURNEY_CONFIG` selects a demo profile; check the adult setup panel for that journey capability.

The full CLI uses the same pipeline without the interactive naming pause:

```powershell
.venv\Scripts\python.exe -m firefly run data/photos/rabbit-white.jpg data/photos/cat-orange.jpg data/photos/dog-brown.jpg --config config/web.json --topic curiosity --output outputs/live
```

A user-authorized one-photo live pilot completed with the animal named Bắp, four eight-page story languages and 16 EN/VI recordings. Its shared application estimate including debugging/retries was about **$0.55**; this is not an expected per-book price or a provider invoice. See [actual evidence and samples](docs/evidence/live-pilot/verification.json) and [limits](docs/FLOW-REBUILD.md). No live three-photo batch or full-bonus evaluation was run.

CLI runs use canonical names; personalized web runs save a per-book name list. Repeating the same CLI command resumes verified checkpoints. The free fixture journey profile `config/demo-journey.json` is for explicitly labeled offline UX testing only; select it through `FIREFLY_JOURNEY_CONFIG`. It is not AI quality evidence. Leave `FIREFLY_CONFIG` unset to keep prepared books available in the app.

The primary creation flow uses local YOLO plus an OpenAI reference-image review. The older `/api/scan` adapter can still invoke Gemini when `GEMINI_API_KEY` is configured; use empty keys when testing prepared books. Voice auditions also require provider credentials and explicit confirmation. Respect the user's approximately $5 budget, estimated $4 application ceiling and reserve; provider billing remains authoritative. Preserve existing ledgers, checkpoints and audio caches.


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

For all optional bonus paths, use `config/web-all-bonuses.json` through `FIREFLY_JOURNEY_CONFIG` (or CLI `--config`). First install `requirements-alignment.lock` and run `python -m firefly doctor --config config/web-all-bonuses.json --prepare-alignment`. This can download local alignment weights. It enables four-language audio, measured timing and reference sprites; it can spend more of the shared $4 application ceiling. Try one photo and review identity/pronunciation before any batch. A configured bonus is not proof of live quality or earned points.

## Project layout and evidence

```text
server.ts          Express API, prepared demo jobs, optional scan/voice adapters
scripts/start.mjs  Cross-platform production launcher
firefly/           Shared Python pipeline, providers, validation, worker and CLI
journeys.ts        Queued web journeys and the character-name continuation
frontend/          React/TypeScript garden, reader, adult area and Voice Studio
config/            World, languages, voices and provider profiles
prompts/           Retained generation/review prompts
samples/demo/      Prepared story JSON, artwork and recorded audio
public/            Additional imported assets
data/photos/       Labeled source photos and provenance
tests/             Node startup and demo API smoke tests
docs/              Requirements, architecture, historical results and art evidence
```

The [acceptance map](docs/REQUIREMENTS.md) includes the original core and bonus requirements. [Architecture](docs/ARCHITECTURE.md), [results](docs/RESULTS.md), [status](docs/STATUS.md) and [demo guide](docs/DEMO.md) retain evidence from the earlier Python pipeline; they are historical evidence, not a live verification of the restored worker. The [compatibility audit](docs/COMPATIBILITY-AUDIT.md) describes the historical Node import; [FLOW-REBUILD.md](docs/FLOW-REBUILD.md) describes the current restoration and checked limits.

The [R3 report](docs/r3/REPORT.md) distinguishes prepared presentation artwork from runtime AI outputs. [R4A Voice Studio](docs/r4a/README.md) and the [Voice Bible](VOICE-BIBLE.md) describe recorded references and voice casting. Ungenerated candidates remain labeled. No unexecuted API call, fabricated timing, fixture lookup or unmeasured score should be presented as live evidence.

Development uses the candidate's verified Git identity and preserves the recruiter's initial commit, with AI assistance disclosed in [AI_TOOLS.md](AI_TOOLS.md).
