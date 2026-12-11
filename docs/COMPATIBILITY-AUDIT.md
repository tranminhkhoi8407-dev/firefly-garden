# GitHub Import Compatibility Audit — Firefly Garden / Đom Đóm

Audit date: **2026-12-11**. Scope: comparison between the imported GitHub repository (`tranminhkhoi8407-dev/game`) and the Node.js 22 / Express 4 / Vite 7 preview runtime in AI Studio.

## 1. Preserved Assets, Configurations, and Data

- **Canonical world & configurations**: `config/world.json`, `config/default.json`, `config/demo.json`, `config/all-bonuses.json`, `config/submission.json`, `config/character-voices.json`, `config/voice-benchmark.json`, `config/azure.json`, `config/comfyui.json`, `config/economy.json`, and `prompts/` are intact and consumed by the server and frontend.
- **Prepared demo books (`samples/demo/`)**: All five authored fixture books remain intact on disk:
  - `rabbit-white-7183966ba3-demo` (Mimi, `rabbit`, `white`)
  - `cat-orange-9faf561ee4-demo` (Nori, `cat`, `orange`)
  - `dog-brown-746a342ce5-demo` (Bobo, `dog`, `brown`)
  - `duck-yellow-122055ec91-demo` (Lulu, `duck`, `yellow`)
  - `turtle-brown-f96488ed3e-demo` (Tilo, `turtle`, `brown`)
  - Each book has 8 pages × 4 languages (`en`, `vi`, `fr-FR`, `es-ES`), canonical IDs, `illustration-prompts.json`, `scan.json`, `events.jsonl`, `config.used.json`, `viewer.html`, and eSpeak audio manifests with measured word timings (`audio-manifest.json`).
- **Evaluation photo dataset (`data/photos/`)**: `manifest.json` and all 10 labeled photos (`cat-black`, `cat-orange`, `dog-brown`, `duck-yellow`, `duck-yellow-2`, `rabbit-brown`, `rabbit-white`, `turtle-brown`, `unknown-horse`, `unknown-horse-2`).
- **Authored matte-clay artwork (`frontend/public/art/r2/`, `frontend/public/art/r3/`)**: All R2 master layers, R3 WebP responsive sprites, and `manifest.json`.
- **Voice audition audio (`frontend/public/narration/`, `frontend/public/voice-studio/`)**: Real recorded OpenAI Realtime (`gpt-realtime-2.1-mini`) and eSpeak takes cataloged in `frontend/public/voice-studio/catalog.json`, plus `voices.json` and `guidance.json`.
- **Existing routes preserved**: `/`, `/r2.html`, `/voice-studio.html`, `/voices.html`, and all 12 core API routes (`/api/health`, `/api/world`, `/api/photos`, `/api/photos/:ident/image`, `/api/demo/readiness`, `/api/library`, `/api/books/:ident`, `/api/books/:ident/files/*`, `/api/books/:ident/download`, `/api/uploads`, `/api/jobs`, `/api/jobs/:ident`, `/api/settings`).

## 2. Container Runtime Changes & Honest Gaps

- **Backend runtime**: This container runs **Node.js 22** without Python FastAPI installed. During initial AI Studio import stabilization, `firefly/`, `pyproject.toml`, `scripts/`, and `tests/` were replaced in the preview runtime by `/server.ts` (Express 4 + Vite middleware on `0.0.0.0:3000`). The Python CLI/worker source remains in the upstream GitHub repository.
- **Live generation worker**: `server.ts` enforces demo-mode integrity checks (`preparedBookReady`), upload magic-byte + header dimension checks (`<= 24 MP`, `<= 10 MB`), origin/token authorization, rate limiting, and ZIP artifact streaming. Full live Python pipeline execution (vision scan, outline/story/repair LLM passes, Faster-Whisper forced alignment, ComfyUI/OpenAI image batching) still requires the Python pipeline environment or configured API keys; `POST /api/jobs` returns HTTP 503 with honest diagnostics when live execution is requested without a worker/key.
- **Voice synthesis adapters**: Voice Studio supports OpenAI Realtime, Azure Speech, Gemini 3.8 TTS (`@google/genai`), and eSpeak fixture comparison with upfront cost estimation and confirmation gating. With zero API keys configured (`OPENAI_API_KEY`, `GEMINI_API_KEY`, `AZURE_SPEECH_KEY` absent), ungenerated takes remain truthfully marked as pending (`0` paid API calls spent).
- **Art & performance scope**: Full layered R2/R3 2.5D stages are authored for Bobo & Pip pages 4 and 6; Bobo's remaining 6 pages use contextual portrait pairings, and Mimi/Nori/Lulu/Tilo demo books use honest R3 character + Pip portrait stages while runtime uploaded books use their own generated/supplied `character.png` and illustrations.
