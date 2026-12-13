# Acceptance map

Source: the user's confidential Gameloft Saigon AI Engineer Intern test, December 2026. Do not redistribute the source PDF. The brief remains authoritative.

## Core (100)

| Part | Points | Acceptance |
|---|---:|---|
| A | 20 | Five configured species; five shared colors; unknown rejection; machine-readable scan; held-out evaluation with sourced images; never train on the test images. |
| B | 8 | Image API called from code; correct species/color; simple background; parameterized positive and negative instructions; retry/config; record model, seed support and size. |
| C | 16 | English, ages 5–7; exactly two characters; canonical names/slogans/skills; at least two areas with motivated moves; both skills causally solve a problem; beginning/problem/solution/happy ending; eight pages, each <=40 words; safety review; outline/write/refine prompts committed. |
| D | 15 | EN, fr-FR, es-ES, VI with identical page/segment IDs; localized canonical names, gender, pronouns and slogans; species noun before name; locale punctuation; faithful, natural child-friendly translation; prompts retained. |
| E | 10 | Page audio EN and VI; fixed narrator per language, slow/clear; code applies pronunciation aliases without modifying display text; content-addressed cache; manifest with text/file/duration; nonempty and plausible-duration checks. |
| F | 23 | One command, >=3 photos, one folder per input; isolate failures; retry transient errors; timestamped start/end/duration/error logs including every TTS call; external config/secrets; clean-machine README. |
| G | 8 | 1–2 page architecture document with flow/tradeoffs; reproducible real scan metrics and sample outputs; <=5 minute demo or results page with audio; AI tools declaration; full-run log; private GitHub repository. |

## Every bonus (32, total score capped at 100)

| Part | Points | Evidence to produce |
|---|---:|---|
| B animation | 2 | GIF or sprite sheet with >=4 frames generated automatically. |
| B consistency | 3 | Fixed reference details across frames; identity check and method explained. Fixed seed alone is not proof. |
| B context | 2 | Story-driven pose/expression variables and prompts. |
| C repair | 4 | Requirement issues -> bounded fix -> recheck; before/after versions retained. |
| C illustrations | 3 | Image OR image prompt for every page, linked to character identity. |
| D repair | 3 | Four quality groups reviewed; issues -> repair -> recheck, retained evidence. |
| D back-translation | 2 | Each target back-translated to EN; source-vs-back meaning differences reported. |
| E FR/ES | 2 | Audio for every page in fr-FR/es-ES with voice/pronunciation rules. |
| E timing | 2 | Measured word start/end times, mapped back from pronunciation aliases to display words; UI highlighting. Never synthesize evenly spaced timestamps. |
| E speakers | 2 | Narrator/main use fixed toy voice; supporting dialogue uses distinct fixed voice; speaker segments in JSON. |
| F resume | 3 | Interrupt/restart; verified checkpoints reuse complete artifacts and invalidate changed dependencies. |
| F tools | 2 | Text provider and model/image provider swapped by config with genuine adapters. |
| G viewer | 2 | Character, page navigation, four languages and per-page playback. |

Bonuses require >=60% of core points in their own part. No score is promised.

## Product decisions

- New photo-based books use softly dimensional 2.5D picture-book art in a firefly garden, preserving visible photo traits without invented accessories. Existing authored 2D gouache assets retain their provenance. Five topics cover courage, curiosity, kindness, creativity and perseverance.
- Children see large tap targets, photo/camera controls and contextual guidance; adults see configuration and diagnostics.
- Entry: standalone landing without the app header; child name and age 5–7; camera/upload; automatic animal detection and reference-based character; child names the generated animal; then story, translations and audio. Returning visitors see the landing with their remembered profile and read-again action. One tap listens; pause/replay/back remain available.
- Personalized web books use the child's chosen animal name with the localized species prefix, retaining canonical skills/slogans. Canonical CLI submission mode keeps the fixed configured names.
- Each finished story plants a flower in a local garden bookshelf. No pressure, timers or loss mechanics.
- Each generated story contains only one main and one supporting character. The supporting characters are the five garden friends (declared in `config/world.json` → `supporting_characters`): the friend of another species chosen for the topic. The location has five areas; the demo-only places are in `config/demo-areas.json`.
- Completion milestones are committed separately and pushed as authorization permits; never fabricate history or treat fixtures as live results.
- The user had about $5 API credit at the start. Actual provider billing is authoritative. All bonuses are implemented; the expensive profile is explicit. On 2026-12-13 the application spending ceiling was removed at the user's request: a book stops only on a content-rule violation, and the ledger only records estimates.
