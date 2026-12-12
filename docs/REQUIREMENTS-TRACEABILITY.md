> **Archived record.** This page describes an earlier state of the project and is kept for history only. The current setup and run instructions are in the [README Quickstart](../README.md#quickstart-the-one-command-pipeline); current measured results are in [RESULTS.md](RESULTS.md).

# Requirements Traceability Matrix (`docs/REQUIREMENTS.md`)

Verification date: **2026-12-11**. Status distinctions follow `AGENTS.md`: **Demo verified** (fixture/preview), **Implemented (unverified live)** (code/contract exists, live API key not present), or **Upstream Python pipeline** (exists in upstream repo; not executed in Node-only preview container).

## Core Requirements (100 Points Rubric)

| Part | Requirement | Implementation & Artifacts | Verification Status |
|---|---|---|---|
| **A (20)** | 5 species, 5 colors, `unknown` rejection, held-out dataset, machine-readable scan | `config/world.json`, `data/photos/manifest.json`, `samples/demo/*/scan.json`, `server.ts` (`/api/photos`, `/api/library`) | **Demo verified** for schema & unknown labels (`unknown-horse*`); live vision accuracy unmeasured (`OPENAI_API_KEY` absent) |
| **B (8)** | Image API call, species/color fidelity, parameterized prompts, model/seed/size logging | `samples/demo/*/illustration-prompts.json`, `frontend/public/art/r2/` & `r3/`, upstream `firefly/media.py` | Authored R2/R3 matte-clay art verified; live Image API unmeasured |
| **C (16)** | EN ages 5–7, 2 characters, canonical slogans/skills, >=2 areas, causal solution, 8 pages <=40 words, safety | `samples/demo/*/stories/en.json`, `config/world.json`, `prompts/`, `Reader.tsx`, Vocabulary/Think & Discover cards | **Demo verified** across all 5 demo books (8 pages, <=40 EN words/page, causal structure) |
| **D (15)** | EN, fr-FR, es-ES, VI with identical page/segment IDs, localized names/pronouns/slogans, species noun before name | `samples/demo/*/stories/{en,vi,fr-FR,es-ES}.json`, `frontend/src/i18n.ts` | **Demo verified** across all 4 languages in Reader & Inspector |
| **E (10)** | EN/VI page audio, fixed narrator, pronunciation aliases without altering display text, manifest, cache, plausibility checks | `samples/demo/*/audio-manifest.json`, `samples/demo/*/audio/*.mp3`, `frontend/public/voice-studio/catalog.json` | **Demo verified** with eSpeak MP3 fixtures & R4A catalog; live TTS not run ($0 spent) |
| **F (23)** | Batch >=3 photos, folder-per-input isolation, retry, event logs, config/secrets separation | `server.ts`, `samples/demo/batch-summary.json`, `samples/demo/*/events.jsonl`, `samples/demo/*/config.used.json`, `.env.example` | **Node preview verified** for config/secrets/uploads/ZIP/inspector; full live batch worker lives in upstream Python repo |
| **G (8)** | Architecture doc, metrics/samples, results viewer, AI disclosure, logs, GitHub repo | `docs/ARCHITECTURE.md`, `docs/RESULTS.md`, `AI_TOOLS.md`, `InspectorModal.tsx`, `Reader.tsx`, `VoiceStudio.tsx` | **Verified** in preview UI & `/api/books/:ident/inspector` |

## Bonus Paths (32 Points Cap)

| Bonus | Requirement | Implementation & Evidence | Status |
|---|---|---|---|
| **B animation (2)** | >=4 frame sprite sheet/GIF | `frontend/public/art/r3/pip-action-{1..4}.webp`, `StoryScene.tsx` | **Demo verified** (page 6 4-frame performance + replay/pause) |
| **B consistency (3)** | Reference identity consistency | `docs/r2/consistency-evidence.json`, `presentation.ts`, `Home.tsx` identity guards | **Demo verified** (strict species/color/mode matching) |
| **B context (2)** | Story-driven poses/expressions | `stories/*.json` (`pose`, `expression`), `scenes.ts`, `StoryScene.tsx` | **Demo verified** |
| **C repair / D repair / D back-translation (9)** | Quality review, bounded repair, back-translation diffs | `server.ts` (`/api/books/:ident`), `InspectorModal.tsx` | **Demo verified** (reports empty/fixture state honestly when absent; renders real `quality/` & `back-translation/` when present) |
| **C illustrations (3)** | Identity-linked page prompts/images | `samples/demo/*/illustration-prompts.json`, `InspectorModal.tsx` | **Demo verified** (all 8 prompts inspectable) |
| **E FR/ES audio (2)** | `fr-FR` & `es-ES` page audio | `samples/demo/*/audio-manifest.json` (`fr-FR`, `es-ES` MP3s) | **Demo verified** (eSpeak fixtures) |
| **E timing (2)** | Measured word timestamps mapped to display words | `Reader.tsx` (`clip.words`), `performance.ts` | **Demo verified** (strictly uses measured `clip.words`; never synthesizes fake timings) |
| **E speakers (2)** | Narrator + distinct supporting/character voices | `Reader.tsx` (`characterVoice`), `VoiceStudio.tsx`, `config/character-voices.json` | **Demo verified** (`character_audio` optional + narrator track) |
| **F resume / tools (5)** | Checkpoints & swappable providers | `server.ts` (`/api/voices/providers`, `/api/settings`), `config/*.json` | **Provider registry verified** ($0 paid execution) |
| **G viewer (2)** | Character, 4 languages, page navigation & playback | `Reader.tsx`, `StoryScene.tsx`, `viewer.html` | **Verified** |
