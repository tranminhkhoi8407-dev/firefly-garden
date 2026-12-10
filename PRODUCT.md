# Product

<!-- impeccable:product-schema 1 -->

Firefly Garden / Đom Đóm is an AI-powered interactive storytelling application for children aged 5–7. This record combines the existing project contracts with the product brief confirmed by the user on 2026-12-10. It records product context for future work; this initialization does not redesign or change the application.

## Platform

web

## Users

| Audience | Situation and job |
| --- | --- |
| Children aged 5–7 | Choose an animal friend, discover a short adventure, listen and follow the story, revisit pages and return to favorite books. Guidance must support early readers with brief contextual spoken help. |
| Parents and caregivers | Help select or upload a photo, support reading and language exploration, use the available sound and voice preferences, and inspect adult information when needed. |
| Technical reviewers | Run and reproduce the Gameloft AI Engineer Intern submission, inspect the complete pipeline and artifacts, evaluate core requirements and bonuses, and distinguish demonstrated results from implemented but unverified capabilities. |

## Product Purpose

Turn an animal photo into an original AI character, a coherent children's story, illustration assets or prompts, translations and page-by-page narration. The main objective is to satisfy the complete Gameloft rubric while delivering a beautiful, memorable children's storytelling experience.

Success requires both a reproducible automated pipeline and a child-friendly product. The child should be able to enter a story, understand the next action, listen comfortably and retain control. Reviewers should be able to trace the output back to the input, prompts, configuration, checks and run evidence. Visual ambition must preserve those outcomes.

The confidential original test is the acceptance authority; [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) is the repository's acceptance map for every core requirement and bonus. Implementing a path does not establish earned points or successful live execution.

## Positioning

A personal animal photo becomes the hero of a gentle adventure in one original, coherent world: the Firefly Garden. Each friend has a recognizable identity, a positive value and a useful skill that contributes to solving the story's problem. The same adventure can be read and heard in four languages.

The intended experience is an interactive children's animated adventure. Story, character expression, narration and exploration carry the product; technical controls serve adults and reviewers.

## Operating Context

- The existing application is a local web app backed by Python/FastAPI, with a React/TypeScript/Vite frontend. The CLI and web API use the same pipeline. Filesystem artifacts, local caches and a single worker support the current delivery. No public deployment, account system or native app has been selected.
- The user's current website address is `http://127.0.0.1:8140/`. Ports are launch configuration, not a product dependency. [README.md](README.md) and [scripts/bootstrap.py](scripts/bootstrap.py) describe local setup; the default documented server port is 8000.
- The child journey includes a short skippable introduction, choosing a friend/photo, automatic story preparation, a tap to start listening, optional automatic page turns and a return to the garden or bookshelf. Pause, replay, previous page and exit remain available.
- Completing a book plants a flower in the local memory garden. There are no pressure timers, streak obligations or loss mechanics. Books and completion memories can be revisited.
- Adults handle personal-photo uploads, available preferences and technical inspection. Reviewers also use the CLI, standalone viewer, downloads, logs, quality reports and evaluation artifacts. Provider settings remain in external configuration; secrets stay on the backend.
- Story content supports `en`, `fr-FR`, `es-ES` and `vi`. The existing application shell is primarily Vietnamese; four story languages do not imply that every interface label is already localized.

## Capabilities and Constraints

### Content and identity contracts

- Recognition supports rabbit, cat, dog, duck and turtle. The five shared input color labels are white, black, brown, orange and yellow. Unsupported or insufficiently identifiable inputs return `unknown`; do not force an unsupported animal into the five species. These are recognition labels, not interface palette instructions.
- Live character generation must preserve the scanned species and dominant body color, canonical identifying features and a child-friendly appearance. Static demo artwork can have explicitly documented limitations and cannot establish live generation accuracy.
- The application uses eight sequential story pages, with at most 40 words per English page. Each story has exactly one main and one supporting character, visits at least two areas with motivated moves, and contains a beginning, problem, solution and happy ending. Both characters speak their canonical slogans and use their skills causally to solve the problem. The separate introduction may show all five main friends.
- [config/world.json](config/world.json) owns species, colors, character and area IDs, names, genders, pronouns, slogans, skills, locale rules and pronunciation notes. Preserve canonical identity and stable page/segment/speaker IDs throughout stories, translations, audio and viewers.
- Translations must preserve meaning and page/segment alignment, use canonical localized names with the species noun before the name, and remain natural and concrete for children. Preserve locale punctuation, grammatical agreement and consistent Vietnamese pronouns.
- Every page has an identity-aware illustration prompt. Actual page image generation is configurable and is currently optional; a prompt is not a generated illustration. Animation paths produce a sprite sheet/GIF with at least four contextual frames and retain consistency checks. Preserve the existing reference-based generation and identity review contracts.
- Retain the outline/write/review/repair flow, bounded repair rounds, before/after versions, translation quality review and back-translation evidence. Safety checks support review; they are not a safety certification.

### Narration and interaction contracts

- Each required page has its own audio file and manifest entry linking display text, spoken text, file and duration. English and Vietnamese audio are core requirements; French and Spanish audio are supported bonus paths.
- Preserve the fixed configured toy/narrator voice per language, slow clear delivery and distinct supporting dialogue. Retain the existing optional main-character/companion narration and adult voice selection without losing the fixed-narrator deliverable. Speaker identity comes from the story segments and configuration.
- Apply pronunciation respellings in code without changing the text shown to the reader. Keep audio caches keyed by content, voice and relevant settings; reuse completed recordings.
- Highlight only words with measured timing evidence mapped back to display text. Unmatched words stay unhighlighted. Do not create evenly spaced or otherwise invented timestamps. Browser speech fallback is not evidence of provider-generated page audio or measured word timing.
- Changing language, leaving a book or opening a suspending overlay must preserve the reader's playback control. Automatic progression must retain pause, replay and back navigation.
- Identify synthetic speech and authored demos honestly. Paid narration of an authored story remains separate evidence from AI recognition, character generation and story generation.

### Pipeline, budget and preservation

- Preserve existing business logic, API endpoints and response contracts, story outputs, translations, audio generation, configuration, prompts and automated tests. A presentation change must continue consuming the existing artifacts rather than replacing the pipeline with hardcoded results.
- Keep the one-command batch flow for at least three photos, separate output folders, per-input failure isolation, bounded transient retries, timestamped step/TTS logs, checksum-verified checkpoints and dependency-aware resume.
- Preserve configurable provider/model adapters, manifests, standalone viewer and downloadable evidence. Retain core requirements and every bonus path described in the acceptance map.
- User API credit is approximately $5; the application's estimated spending ceiling is $4 with a reserve. Provider billing is authoritative. Preserve the shared ledger, checkpoints and audio cache, including uncertain-cost reservations. Visual work must not trigger unrequested paid preparation or generation.
- Credentials belong in environment variables or ignored `.env`, never frontend bundles, logs, documentation or Git. Preserve the optional adult token and existing upload/access protections.
- Maintain licensed input provenance and the AI assistance declaration in [AI_TOOLS.md](AI_TOOLS.md). Preserve other contributors' work and the recruiter's initial commit. Follow [AGENTS.md](AGENTS.md) for checked milestone commits and the candidate's verified Git identity.

## Brand Commitments

The product names are **Firefly Garden** and **Đom Đóm**, with **Khu vườn Đom Đóm** used for the Vietnamese setting. Canonical localized terminology remains in `config/world.json`.

| Main friend | Species | Value |
| --- | --- | --- |
| Mimi | Rabbit / Thỏ | Courage / Dũng cảm |
| Nori | Cat / Mèo | Curiosity / Tò mò |
| Bobo | Dog / Chó | Kindness / Tử tế |
| Lulu | Duck / Vịt | Creativity / Sáng tạo |
| Tilo | Turtle / Rùa | Perseverance / Kiên trì |

The configured supporting characters are Pip, Uma and Teo. The world includes Leaf Gate, Flower Meadow, Brook Bridge, Breezy Hill and Lantern Tree. Preserve their IDs, localized names, skills and identifying details from the canonical configuration.

The user confirmed these binding commitments for the **future presentation**, without requesting implementation during init:

- A premium **2.5D animated storybook**: whimsical, cozy, magical, playful and emotionally engaging.
- Original stylized **3D-looking animal characters**, with soft clay-like materials, expressive eyes and rounded silhouettes.
- Layered **2D environments** with subtle parallax, forming a cohesive visual world across the experience.
- Purposeful animation that supports expression, narrative or understandable feedback.
- Avoid generic AI/dashboard/SaaS presentation, excessive cards, excessive gradients, glassmorphism, meaningless animation, copyrighted characters and inconsistent character artwork.
- Warm, reassuring, short and natural language suited to children; character voices should feel appropriate to their personalities and species while preserving intelligibility and the supplied story text.

Existing artwork, [docs/ART.md](docs/ART.md), character/sprite prompts and the acceptance map describe the earlier 2D gouache implementation. Preserve that historical provenance and the existing assets. The user's 2026-12-10 brief establishes the future presentation direction where those older style descriptions differ; it does not claim a 2.5D redesign has shipped or authorize changing prompts, configuration or runtime behavior in this initialization.

## Evidence on Hand

| Source | What it supplies and its limits |
| --- | --- |
| [README.md](README.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/ARCHITECTURE.pdf](docs/ARCHITECTURE.pdf) | Setup, architecture, flow and tradeoffs for the existing implementation. |
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | Core and bonus acceptance map. The confidential original Gameloft test must not be redistributed in this repository. |
| [config/world.json](config/world.json), [config/default.json](config/default.json), [prompts/](prompts/) | Canonical world, configurable live behavior and retained generation/review instructions. Configuration demonstrates intent, not successful provider execution. |
| [data/photos/manifest.json](data/photos/manifest.json), [docs/DATA.md](docs/DATA.md) | Sourced, labeled test photos, hashes, licenses and label caveats. The small dataset does not establish hidden-set performance; do not train on the test images. |
| [samples/demo/](samples/demo/) | Three packaged authored books inspected during init, with four story locales, page illustration prompts and recorded eSpeak audio manifests. These are labeled fixture outputs; fixture scan confidence is not model accuracy. |
| [frontend/public/art/](frontend/public/art/), [docs/ART.md](docs/ART.md), [docs/screenshots/](docs/screenshots/) | Existing original 2D product assets, their provenance and saved interface captures. Static art and screenshots do not prove runtime image generation or current server availability. |
| [firefly/](firefly/), [frontend/src/](frontend/src/), [tests/](tests/), [scripts/](scripts/) | Pipeline, API, reader, adapter contracts, automated checks and preparation/export workflows. An implemented branch or mocked test is not live quality evidence. |
| [docs/STATUS.md](docs/STATUS.md), [docs/RESULTS.md](docs/RESULTS.md), [docs/DEMO.md](docs/DEMO.md) | Dated verification records, known gaps and submission/demo procedure. Check their dates against actual run artifacts before repeating claims about current completion, costs or paid usage. |

Current working-tree narration work also includes native character auditions and prepared narration with separate provenance. Inspect the relevant audio manifests, checksums and provenance when describing a recording. Do not generalize a successful audition or narration pilot into a completed live scan-to-story submission, or copy an older zero-paid-calls statement as a current fact. Metrics, timings, model quality, latency and scored evidence must come from the actual corresponding run.

## Product Principles

1. Give the child one understandable next action and control over listening and navigation; keep technical complexity in the adult experience.
2. Make character, environment, narration and interaction belong to one original story world. Preserve identity and story meaning across pages and languages.
3. Let the story lead. Expression and motion should help comprehension and emotional engagement while keeping reading and listening comfortable.
4. Make the full pipeline reproducible and reviewable. Product polish must preserve acceptance coverage, honest provenance and inspectable artifacts.
5. Respect the user's budget and completed work. Reuse validated outputs and recordings, retain evidence, and distinguish demonstrated capability from intended capability.

## Accessibility & Inclusion

- Children are early readers: use generous tap targets, brief contextual guidance and recognizable actions. Support spoken guidance while keeping text available and sound controls accessible.
- Keep visible keyboard focus, meaningful control labels, keyboard navigation, usable modal focus behavior and legible text. Do not depend on color alone to communicate a necessary action or state.
- Preserve responsive use on desktop, tablet and mobile web. Child controls, reading and playback must remain reachable without horizontal overflow.
- Honor reduced-motion preferences, including a calm alternative to animated characters and any future parallax. Reading and playback must remain usable with motion reduced and sound off.
- Preserve Vietnamese diacritics and French/Spanish punctuation, glyphs and natural language. Longer translations must remain readable without clipping or changing story meaning.
- Maintain pause, replay, manual page navigation and graceful handling of missing audio or unsupported photos. Do not present technical diagnostics as instructions for children.

## Open Decisions and Current Scope

- The implementation method for the future 2.5D presentation remains undecided: the brief specifies the appearance and experience, not a real-time 3D engine, model format or replacement frontend framework.
- A future design task must establish the asset migration and rendering approach while preserving canonical species, scanned colors, identities and existing output contracts. No new visual system, palette, typography, component design or surface strategy is selected here.
- This init creates only this product record. Existing design documentation, artwork, application source, pipeline behavior, configuration, prompts, generated outputs and tests remain outside the change.
