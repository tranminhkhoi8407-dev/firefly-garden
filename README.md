# Firefly Garden · Đom Đóm

A picture-book garden for children aged 5–7: choose an animal photo, open a prepared adventure, read in four languages and listen page by page. **Candidate:** Trần Minh Khôi. AI assistance is disclosed in [AI_TOOLS.md](AI_TOOLS.md).

This checkout runs **Node.js + Express + React/Vite**, with a restored **Python worker** for photo-to-book generation. The Node server remains the web entry point. The worker is optional for reading prepared demos; install it below to create new characters and stories. Older evidence documents may describe a different UI or runtime; see [the current rebuild notes](docs/FLOW-REBUILD.md).

![Firefly Garden](docs/screenshots/home-desktop.webp)

## Chạy trên Windows / Run locally

Requires **Node.js 22.12+ within version 22, or Node.js 24+**, with npm. This checkout was checked with Node.js 24.15.0 on Windows. Python and Bun are not required to read the bundled demo books.

Open PowerShell in the repository root (the folder containing `server.ts` and `package.json`):

```powershell
cd C:\Users\Admin\Desktop\game
npm ci
npm run dev
```

Open **http://localhost:3000**. Keep the terminal running. Stop the server with **Ctrl+C**. On later launches, only run `npm run dev`; repeat `npm ci` after dependency changes or on a fresh checkout.

The Express server serves both the API and Vite frontend on the same port. Install dependencies at the **repository root**, not inside `frontend/`. The root `package-lock.json` records the current complete app dependencies; `frontend/package-lock.json` and `bun.lock` are older import artifacts.

For the bundled demo, leave API keys empty. Enter a name or skip the welcome screen, choose a sample photo, then open its prepared book. These are authored fixtures with recorded audio; they do not demonstrate live AI generation or recognition accuracy. No paid request is needed for this flow.

The current reader excludes legacy eSpeak clips and uses browser speech when a preferred recording or optional API voice is unavailable. Listening therefore depends on the browser/OS having a voice for the selected language; the included eSpeak files remain available in book downloads and through the API. Opening and reading the sample books requires no speech provider.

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
| `scripts/bootstrap.py` / `firefly` not found | Those belong to the earlier Python checkout. Use the root npm commands above. |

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
```

`lint` checks server and frontend TypeScript. `build` produces `frontend/dist/`. The Node startup tests launch development and production servers on temporary ports, check the homepage and Voice Studio, submit an offline demo job, load its four-language book and fetch a real audio file. They use temporary output folders and empty provider keys. Build before running the tests.

Useful pages:

- Main app: http://localhost:3000/
- Voice auditions: http://localhost:3000/voice-studio.html
- Recorded voice references: http://localhost:3000/voices.html
- Server health and capability flags: http://localhost:3000/api/health

## Optional API configuration and current limits

No `.env` is required for prepared demo playback. To configure optional live adapters, copy the template once and edit it locally:

```powershell
Copy-Item .env.example .env
```

Do not overwrite an existing `.env`. Restart the server after changing environment variables. Keys are read by the server and must never be committed or put in frontend code. `.env` and runtime output folders are ignored by Git.

Install the worker with Python 3.11+ (verified with 3.12 on Windows):

```powershell
python scripts/setup_worker.py
```

This creates `.venv` if needed, installs pinned runtime/CPU YOLO packages and downloads weights into `outputs/.cache/models/`. It makes no paid API call. Doctor still reports a missing key until you set `OPENAI_API_KEY` locally. `npm run dev` remains the web launch command.

New web journeys use `config/web.json`: local YOLO, reference-photo appearance review, OpenAI image editing, bounded story/translation review, and cached EN/VI page audio. The worker pauses after character generation so the child can name the animal. `/api/journeys/capabilities` checks prerequisites without paid requests. The full CLI uses the same pipeline without the interactive naming pause:

```powershell
.venv\Scripts\python.exe -m firefly run data/photos/rabbit-white.jpg data/photos/cat-orange.jpg data/photos/dog-brown.jpg --config config/web.json --output outputs/live
```

CLI runs use canonical names; personalized web runs save a per-book name list. Repeating the same CLI command resumes verified checkpoints. The free fixture journey profile `config/demo-journey.json` is for explicitly labeled offline UX testing only; select it through `FIREFLY_JOURNEY_CONFIG`. It is not AI quality evidence. Leave `FIREFLY_CONFIG` unset to keep prepared books available in the app.

With `GEMINI_API_KEY` configured, scanning a photo can invoke a paid request; use empty keys when testing the free sample flow. Voice auditions also require provider credentials and explicit confirmation. Respect the user's approximately $5 budget, estimated $4 application ceiling and reserve; provider billing remains authoritative. Preserve existing ledgers, checkpoints and audio caches.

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

The [acceptance map](docs/REQUIREMENTS.md) includes the original core and bonus requirements. [Architecture](docs/ARCHITECTURE.md), [results](docs/RESULTS.md), [status](docs/STATUS.md) and [demo guide](docs/DEMO.md) retain evidence from the earlier Python pipeline; they are historical evidence, not a live verification of the restored worker. The [compatibility audit](docs/COMPATIBILITY-AUDIT.md) describes the Node import and remaining gaps.

The [R3 report](docs/r3/REPORT.md) distinguishes prepared presentation artwork from runtime AI outputs. [R4A Voice Studio](docs/r4a/README.md) and the [Voice Bible](VOICE-BIBLE.md) describe recorded references and voice casting. Ungenerated candidates remain labeled. No unexecuted API call, fabricated timing, fixture lookup or unmeasured score should be presented as live evidence.

Development uses the candidate's verified Git identity and preserves the recruiter's initial commit, with AI assistance disclosed in [AI_TOOLS.md](AI_TOOLS.md).
