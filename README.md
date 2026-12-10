# Firefly Garden · Đom Đóm

A photo becomes a picture-book friend, an eight-page adventure, four translations and page-by-page narration. Designed for children aged 5-7: large choices, a short skippable prologue, contextual help and automatic page turning. Adults get uploads, run diagnostics and downloadable evidence.

**Candidate:** Trần Minh Khôi. **Status:** the complete local demo is runnable and browser-tested. Live AI adapters and every bonus path are implemented, but live model quality, scan accuracy and paid usage are **not yet measured**. Add a local API key and follow the live verification steps before submitting this as a completed AI run. See [current evidence](docs/STATUS.md) and [AI tools declaration](AI_TOOLS.md).

![Firefly Garden](docs/screenshots/home-desktop.webp)

## Run locally

Requires **Python 3.11+** (verified with 3.12 on Windows x64) and **Node.js 22.12+ or 24 LTS**, with npm. From this repository:

```powershell
python scripts/bootstrap.py
```

Open **http://127.0.0.1:8000**. Setup creates `.venv`, installs the recorded dependency versions, builds React and starts a local server. Bundled samples work without an API key and make **zero paid requests**. After the first setup, `python scripts/bootstrap.py --no-install` launches the existing build.

Manual setup, Windows PowerShell:

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.lock
.venv\Scripts\python.exe -m pip install -e . --no-deps
Set-Location frontend
npm ci
npm run build
Set-Location ..
.venv\Scripts\python.exe -m firefly serve --config config/demo.json
```

On macOS/Linux, use `.venv/bin/python` instead of `.venv\Scripts\python.exe`. The source checkout is the supported installation layout because prompts, configuration and artwork live alongside the package. `pip install -e '.[dev,demo,browser]'` is an alternative for development.

Offline character selection opens a matching **prepared, authored demo book**, not a new AI generation. Readiness is checked through `/api/demo/readiness` against the input hash, four eight-page stories, and the required nonempty audio files (including recorded provenance checksums when present). The packaged set currently has Mimi, Nori and Bobo; Lulu/Tilo offer those ready alternatives. Missing or incomplete assets are not advertised as ready. Arbitrary photo generation remains a separate live-mode pipeline. Existing pipeline/CLI endpoints and narration signature guards are retained.

## Run the real AI pipeline

Copy `.env.example` to `.env`, then set `OPENAI_API_KEY` **locally**. The key is read only by Python; never paste it into the browser, source code or a commit. Optional Azure and compatible-endpoint variables are documented in the example.

```powershell
Copy-Item .env.example .env
.venv\Scripts\python.exe -m pip install -r requirements-alignment.lock
.venv\Scripts\python.exe -m firefly doctor --config config/all-bonuses.json
.venv\Scripts\python.exe -m firefly doctor --config config/all-bonuses.json --prepare-alignment
```

`doctor` makes no paid request. It checks credentials and local prerequisites; it cannot certify account/model access or speech quality. `--prepare-alignment` downloads/loads local Whisper weights into `outputs/.cache/whisper` before paid work; a missing API key is still reported separately. Otherwise the weights download on first use. The bundled `imageio-ffmpeg` wheel provides ffmpeg when it is absent from PATH.

First run **one** photo to check species/color, character identity, every language and pronunciation before spending on a batch:

```powershell
.venv\Scripts\python.exe -m firefly run data/photos/rabbit-white.jpg --config config/all-bonuses.json --output outputs/live
```

Then the required three-photo batch runs with one command; the first photo resumes:

```powershell
.venv\Scripts\python.exe -m firefly run data/photos/rabbit-white.jpg data/photos/cat-orange.jpg data/photos/dog-brown.jpg --config config/all-bonuses.json --output outputs/live
```

For live uploads through the website:

```powershell
.venv\Scripts\python.exe -m firefly serve --config config/all-bonuses.json --output outputs/live
```

The default host is `127.0.0.1`. An optional `FIREFLY_ADMIN_TOKEN` protects job creation and uploads; enter it in the adult panel. The local app has no user accounts or internet deployment configuration.

## Core and bonuses

| Area | Implementation |
|---|---|
| Scan | Five species and five colors, explicit unknown, optional bounding box, confidence threshold and real evaluation command |
| Character | Runtime image API, negative instructions, reference editing and identity review; model/size/seed support retained |
| Animation bonuses | Four story-driven sprite frames, reference comparison and contextual pose checks; GIF export |
| Story | Outline → eight pages → deterministic + semantic review → bounded repair; versions and reports retained |
| Illustration bonus | An identity-aware image prompt for every page; actual page image generation is optional |
| Translation | EN → fr-FR/es-ES/VI, canonical names, pronouns and locale punctuation; review/repair and back-translation differences |
| Speech | Fixed narrator/main voice, distinct supporting voice, code-level pronunciation aliases, slow reading, hash cache and duration checks |
| Speech bonuses | All four audio languages, measured word timing and synchronized highlighting |
| Pipeline bonuses | Hash-verified checkpoints/resume; configurable text, image and speech adapters |
| Viewer bonus | Character, page navigation, language switching and individual page audio; standalone HTML and full React reader |

Detailed [rubric map](docs/REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md), [results](docs/RESULTS.md), [five-minute demo guide](docs/DEMO.md). Bonus implementation does not establish earned points; live evidence and the part-specific core threshold still matter.

## Profiles and budget

| Config | Purpose |
|---|---|
| `demo.json` | Offline playback of prepared authored fixtures; packaged eSpeak recordings or prepared narration with its own provenance; no paid requests |
| `default.json`, `all-bonuses.json` | Live, four audio locales, reference sprites, reviews/back-translation, required measured alignment |
| `economy.json` | EN/VI audio, optional alignment; explicitly gives up some speech bonuses |
| `azure.json` | Alternate real Azure Speech adapter; Azure billing is separate |
| `compatible.json` | Alternate Responses-compatible endpoint and model from configuration |
| `comfyui.json` | Real ComfyUI workflow adapter; local SDXL checkpoint required. Its supplied basic workflow does not use reference-image editing; do not claim the same identity guarantee as the default adapter. |

The app reserves estimated cost before a request and reconciles available usage. Uncertain requests retain their reservation. Its default **$4 estimated ceiling** leaves roughly $1 of the user's $5 for reserve. Live CLI batches, web jobs and recognition evaluation share `outputs/budget-ledger.json`, even when their output folders differ. Demo ledgers stay separate. It cannot observe other applications, enforce an account-wide cap or guarantee a fixed final price. The provider dashboard is authoritative; inspect `outputs/budget-ledger.json`. Quality checks and translations finish before paid audio; cache and resume prevent unnecessary calls. Do not delete the ledger/cache to work around a budget stop.

## Outputs and recovery

Each input has a separate hash-based folder containing `scan.json`, `character.png`, story JSON per locale, quality versions/reviews, back-translations, illustration prompts, audio manifest/files, a standalone `viewer.html`, `events.jsonl`, `config.used.json` and checkpoints. Live sprites additionally produce `sprites.png`, identity evidence and `character.gif`.

Unknown inputs are skipped kindly; other inputs continue. Invalid images and exhausted provider errors fail only that input. Transient transport/rate-limit errors retry with a bound. The CLI exits `2` on failures or an intentional interruption. Retry the **same command with the same output directory** to resume. A corrupt artifact, changed input, prompt or relevant config invalidates its checkpoint.

Demonstrate resume without API cost:

```powershell
.venv\Scripts\python.exe -m firefly run data/photos/rabbit-white.jpg --config config/demo.json --output outputs/resume-demo --stop-after story
.venv\Scripts\python.exe -m firefly run data/photos/rabbit-white.jpg --config config/demo.json --output outputs/resume-demo
```

`resume_hit` events show reused steps. The compact copies under `samples/demo` intentionally omit checkpoints: WAVs are transcoded to MP3 for review, so these copies are presentation exports, not resumable working directories.

## Verify and evaluate

```powershell
.venv\Scripts\python.exe -m pytest -q
.venv\Scripts\python.exe -m ruff check firefly tests scripts
.venv\Scripts\python.exe scripts/check_ui.py
.venv\Scripts\python.exe scripts/verify_samples.py
```

The browser check uses installed Chrome/Edge on Windows. Elsewhere, first run `python -m playwright install chromium`. It launches an isolated demo server and checks real playback, word highlighting, auto-turn, locale pause, completion flowers and mobile overflow. Its screenshots and JSON report go to `.cache/ui`.

To measure **real** recognition with the manually labeled test set:

```powershell
.venv\Scripts\python.exe -m firefly evaluate --config config/default.json --manifest data/photos/manifest.json --output outputs/evaluation
```

The evaluator refuses demo mode and includes API failures in denominators. Report known-species, color, joint accuracy, unknown rejection, error counts and the confusion table. Ten images are only a small diagnostic set; the 0.75 confidence threshold is uncalibrated. Expand testing and use a separate validation set before adjusting it. [Photo credits and label caveats](docs/DATA.md) include the ambiguous turtle color. Never report the fixture SHA lookup as model accuracy.

To rebuild the free packaged books, run `python scripts/export_demo.py`. To restore exact photo bytes, run `python scripts/fetch_photos.py`. These commands verify or retain explicit provenance.

## Project layout

```text
firefly/       Python providers, schemas, validators, pipeline, CLI and API
config/        World, locale glossary, voices, pronunciation and adapter profiles
prompts/       Versioned scan, story, review, repair, translation and image prompts
frontend/      React/TypeScript reader, garden and adult diagnostics
data/photos/   Licensed images, exact hashes, labels and provenance
samples/demo/  Three authored books, four languages, 96 recorded page clips
tests/         Failure, repair, resume, budget, provider and API contracts
scripts/       Setup, photo restoration, demo export and browser checks
docs/          Architecture, results, rubric, credits and demo instructions
```

Development uses meaningful feature commits under the candidate's identity, with AI assistance disclosed in [AI_TOOLS.md](AI_TOOLS.md). The recruiter's initial commit is preserved.

## Integrated R3 storybook

The main screen now opens directly into the garden. Choose Bobo to check and open the prepared ribbon adventure, listen in four languages, visit the approved page-4/page-6 scenes, plant the completion flower and reopen the same book from the shelf. Other pages use contextual portraits where a complete scene has not been prepared. Family settings and technical evidence have separate tabs under the clearly labeled adult entry.

For a local prepared demo on the review port after building the frontend:

```powershell
.venv\Scripts\python.exe -m firefly serve --port 8140 --config config/demo-espeak.json --output outputs/r3-preview
.venv\Scripts\python.exe scripts/check_ui.py --url http://127.0.0.1:8140
```

This configuration plays authored, recorded eSpeak fixtures without a paid generation request. R3 does not replace live pipeline outputs with branding assets. [R3 verification, measurements, provenance and remaining scope](docs/r3/REPORT.md) distinguish the integrated presentation from automated AI evidence. The R3 task intentionally leaves changes uncommitted and stops before R4.
