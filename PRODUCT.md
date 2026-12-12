# Product

<!-- impeccable:product-schema 1 -->

Firefly Garden / Đom Đóm is an AI-powered interactive storytelling application for children aged 5–7. This record combines the existing project contracts, the product brief confirmed on 2026-12-10, and the authorized implementation decisions through 2026-12-12. Dated R0–R4A and 11 December photo-to-book sections retain their historical scope; the current journey and 12 December follow-up supersede their garden-first entry and earlier task-specific authorization limits.

## Platform

web

## Users

| Audience | Situation and job |
| --- | --- |
| Children aged 5–7 | Give their name and age, choose or capture an animal photo, name the resulting friend and choose a topic, discover a short adventure, listen and follow the story, and return to favorite books or start another adventure with that friend. Prepared garden demos remain available. Guidance must support early readers with brief contextual spoken help. |
| Parents and caregivers | Help select or upload a photo, support reading and language exploration, use the available sound and voice preferences, and inspect adult information when needed. |
| Technical reviewers | Run and reproduce the Gameloft AI Engineer Intern submission, inspect the complete pipeline and artifacts, evaluate core requirements and bonuses, and distinguish demonstrated results from implemented but unverified capabilities. |

## Product Purpose

Turn an animal photo into an original AI character, a coherent children's story, illustration assets or prompts, translations and page-by-page narration. The main objective is to satisfy the complete Gameloft rubric while delivering a beautiful, memorable children's storytelling experience.

Success requires both a reproducible automated pipeline and a child-friendly product. The child should be able to enter a story, understand the next action, listen comfortably and retain control. Reviewers should be able to trace the output back to the input, prompts, configuration, checks and run evidence. Visual ambition must preserve those outcomes.

The confidential original test is the acceptance authority; [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) is the repository's acceptance map for every core requirement and bonus. Implementing a path does not establish earned points or successful live execution.

Current dated evidence: [2026-12-12 2.5D verification](docs/evidence/2_5d-20261212/README.md) records one complete illustrated live book and a second English story with disclosed editorial repair. The user subsequently reported $0.06 provider credit; paid generation is paused locally. Existing books and audio remain readable. Do not resume paid verification without renewed user instruction.

## Positioning

A personal animal photo becomes the hero of a gentle adventure in one original, coherent world: the Firefly Garden. Each friend has a recognizable identity, a positive value and a useful skill that contributes to solving the story's problem. The same adventure can be read and heard in four languages.

The intended experience is an interactive children's animated adventure. Story, character expression, narration and exploration carry the product; technical controls serve adults and reviewers.

## Operating Context

- The application is a local web app with a Node/Express main server and React/TypeScript/Vite frontend. The private journey bridge in [journeys.ts](journeys.ts) delegates generation to the restored Python worker and pipeline; Python/FastAPI remains the worker/API implementation. The CLI and web journey preserve the same generation contracts and artifact formats. Filesystem artifacts, local caches and a single worker support the current delivery. No public deployment, account system or native app has been selected.
- The user's current website address is `http://127.0.0.1:8140/`. Ports are launch configuration, not a product dependency. [README.md](README.md) and [scripts/bootstrap.py](scripts/bootstrap.py) describe local setup; the default documented server port is 8000.
- The primary child journey starts on an independent, header-free landing: child name and age → uploaded/camera photo → recognition and reference-photo character generation → child names the animal and chooses a topic → story, translations, configured scenes and audio → ready book → existing reader. Processing advances automatically around the explicit naming/topic step; opening a ready book and starting playback remain deliberate actions. A ready book can start another adventure using the same source/profile with a newly chosen topic. The prepared garden, its introduction, bookshelf and memory flow remain available. Pause, replay, previous page and exit remain available in the reader.
- Completing a book plants a flower in the local memory garden. There are no pressure timers, streak obligations or loss mechanics. Books and completion memories can be revisited.
- Adults support photo selection, available preferences and technical inspection. The entry's adult disclosure contains worker setup, capability diagnostics, the optional access token and Voice Studio access. Reviewers also use the CLI, standalone viewer, downloads, logs, quality reports and evaluation artifacts. Provider settings remain in external configuration; secrets stay on the backend.
- Story content and the photo-to-book entry support `en`, `fr-FR`, `es-ES` and `vi`. The entry has its own four-locale copy; this does not imply every retained garden/adult label is localized. Audio coverage follows the selected configuration, independently of translation coverage.
- Return visits show the landing with the locally remembered child profile. Verified unfinished journeys resume through an explicit action; completed and unsupported jobs clear the saved resume reference, as do missing jobs. Completed or last-opened saved books can supply read-again. These local preferences are not accounts or cloud profiles.

## Capabilities and Constraints

### Content and identity contracts

- Recognition supports rabbit, cat, dog, duck and turtle. The five shared input color labels are white, black, brown, orange and yellow. Unsupported or insufficiently identifiable inputs return `unknown`; do not force an unsupported animal into the five species. These are recognition labels, not interface palette instructions.
- Live character generation must preserve the scanned species and dominant body color and a child-friendly appearance. For personalized reference-photo books, the photo governs visible nose color, markings, secondary coat colors, ear/eye details and head/body proportions. Preserve visible accessories only; invent no accessories or hidden features, and never force the prepared Bobo/Pip styling onto an unrelated photo. New art follows the shared [photo-faithful 2.5D contract](config/art-direction.json): sculpted soft tufts or simplified feather/shell forms, matte surfaces and gentle dimensional shading, with photographic microtexture simplified rather than reproduced. Canonical species identity, values, skills and stable IDs remain intact. Static demo artwork can have explicitly documented limitations and cannot establish live generation accuracy.
- The application uses eight sequential story pages, with at most 40 words per English page. Each story has exactly one main and one supporting character, visits at least two areas with motivated moves, and contains a beginning, problem, solution and happy ending. Both characters speak their canonical slogans and use their skills causally to solve the problem. The separate introduction may show all five main friends.
- [config/world.json](config/world.json) owns species, colors, character and area IDs, canonical names, genders, pronouns, slogans, skills, locale rules and pronunciation notes. The canonical CLI/grading path preserves that cast. The personalized web journey stores the child's validated animal name per book, without rewriting the global world or changing stable page/segment/speaker IDs.
- Translations must preserve meaning and page/segment alignment, use the correct localized identity with the species noun before the name, and remain natural and concrete for children. Canonical runs retain canonical localized names; personalized books retain their per-book animal name consistently. Preserve locale punctuation, grammatical agreement and consistent Vietnamese pronouns.
- Every page has an identity-aware illustration prompt and a story-specific scene-plan entry. Actual scene generation remains configurable; the current web profile enables eight per-page images using main/supporting reference portraits, bounded identity/action/style review and resumable per-image artifacts. A plan or prompt is not a generated or successfully reviewed image. The reader uses actual page illustrations when available and otherwise the book's character artifact. Animation paths produce a sprite sheet/GIF with at least four contextual frames and retain consistency checks. Preserve the existing reference-based generation and identity review contracts.
- [config/story-topics.json](config/story-topics.json) owns five localized child-facing topics: kindness/sharing, trying something new, curiosity/discovery, creating together and perseverance. The naming step requires a valid catalog selection. Each new book stores its topic and a stable varied premise; a retry preserves that choice. Prepared demo fixtures retain their authored cast/content even when the topic selector is exercised for interface testing. A topic label alone is not evidence that a newly generated story follows it.
- Retain the outline/write/review/repair flow, bounded repair rounds, before/after versions, translation quality review and back-translation evidence. Safety checks support review; they are not a safety certification.

### Narration and interaction contracts

- Each required page has its own audio file and manifest entry linking display text, spoken text, file and duration. English and Vietnamese audio are core requirements; French and Spanish audio are supported bonus paths.
- Preserve the fixed configured toy/narrator voice per language, slow clear delivery and distinct supporting dialogue. Retain the existing optional main-character/companion narration and adult voice selection without losing the fixed-narrator deliverable. Speaker identity comes from the story segments and configuration.
- Apply pronunciation respellings in code without changing the text shown to the reader. Keep audio caches keyed by content, voice and relevant settings; reuse completed recordings.
- Highlight only words with measured timing evidence mapped back to display text. Unmatched words stay unhighlighted. Do not create evenly spaced or otherwise invented timestamps. Browser speech fallback is not evidence of provider-generated page audio or measured word timing.
- Changing language, leaving a book or opening a suspending overlay must preserve the reader's playback control. Automatic progression must retain pause, replay and back navigation.
- Identify synthetic speech and authored demos honestly. Paid narration of an authored story remains separate evidence from AI recognition, character generation and story generation.

### Pipeline, budget and preservation

- Preserve existing business logic, API endpoints and response contracts, story outputs, translations, audio generation, configuration, prompts and automated tests. The authorized journey adds a private Node-to-Python bridge and resumable job lifecycle while retaining existing pipeline contracts. The interface consumes real job artifacts; the separately labeled fixture profile is for zero-paid local verification.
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
| [config/web.json](config/web.json), [config/web-all-bonuses.json](config/web-all-bonuses.json), [config/demo-journey.json](config/demo-journey.json) | Configurable live web profile, explicit optional all-bonuses profile, and a labeled zero-paid fixture profile. As of 12 December, web enables page illustrations and animation with English/Vietnamese audio; all-bonuses additionally enables French/Spanish audio and required measured alignment. These settings are not a successful run or spending guarantee. Fixture completion proves wiring, not live provider quality. |
| [config/art-direction.json](config/art-direction.json), [config/story-topics.json](config/story-topics.json), [firefly/scenes.py](firefly/scenes.py) | Versioned photo-faithful 2.5D generation direction, five localized topic definitions, and two-reference scene planning/generation/review implementation. Inspect each run's images, prompts, checks and receipts before claiming output quality or complete eight-page scene coverage. |
| [data/photos/manifest.json](data/photos/manifest.json), [docs/DATA.md](docs/DATA.md) | Sourced, labeled test photos, hashes, licenses and label caveats. The small dataset does not establish hidden-set performance; do not train on the test images. |
| [samples/demo/](samples/demo/) | Three packaged authored books inspected during init, with four story locales, page illustration prompts and recorded eSpeak audio manifests. These are labeled fixture outputs; fixture scan confidence is not model accuracy. |
| [frontend/public/art/](frontend/public/art/), [docs/ART.md](docs/ART.md), [docs/screenshots/](docs/screenshots/) | Existing original 2D product assets, their provenance and saved interface captures. Static art and screenshots do not prove runtime image generation or current server availability. |
| [entry art provenance](frontend/public/art/entry/provenance.json), [YOLO baseline](docs/evidence/yolo-baseline/metrics.json) | The entry garden is static built-in image-generation artwork. The small local YOLO baseline reports 6/8 known species, 3/8 known colors and 2/2 unknown rejections; it does not measure the new vision refinement/fallback path or hidden-set generalization. |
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

The following roadmap records earlier decisions and their original task boundaries. The photo-to-book implementation and 12 December follow-up supersede the earlier immediate-garden entry and task-specific commit restrictions. [AGENTS.md](AGENTS.md) now authorizes coherent checked milestone commits and direct pushes to `main` under the user's verified identity. Paid API spending still requires the user's applicable authorization and the existing budget controls; implementation authorization alone is not proof of a paid run.

- On 2026-12-10 the user accepted the critique's R0–R5 roadmap. Implement R0 reliability and R1 usability/accessibility first; stop before the visual redesign. No paid assets/API calls or commits/pushes are authorized by this implementation task.
- After R0/R1, establish the art bible and two benchmark story pages before building the full redesigned journey. Children will enter the magical garden immediately; parents and technical reviewers will have a separate entry point. These are approved future decisions, not claims that the redesigned entry has shipped.
- Offline friend selection opens a matching, pre-generated authored demo when all required story/audio files are ready. It does not represent a new generation or relax the live pipeline's checks. Missing demo content must offer an honest alternative; arbitrary photos still require live mode.

- R2 established the lightweight implementation: existing React, DOM image layers, CSS and sprite frames. On 2026-12-11 the user approved the R2 artwork and visual direction as the application foundation and authorized the integrated R3 journey. No real-time 3D engine or frontend replacement is required.
- R3 adopts the approved clay material, warm light, paper/leaf palette and Nunito/Lora system while preserving canonical species, scanned colors, identities and output contracts. Presentation assets remain separate from runtime generated characters and stories.
- The original init created only this product record. The subsequent R0/R1 task authorizes targeted reliability and accessibility fixes while preserving architecture, pipeline contracts, existing outputs, caching, provenance and budget guards.

## R3 implementation — 11 December 2026

At the R3 milestone the primary entrance became the garden with all five choices; the later photo-to-book entry supersedes that entrance while preserving the garden. The Bobo prepared-book journey integrates R2 page-4/page-6 scenes in the real reader, preserves source prose/audio/timing/languages and playback recovery, and leads to the existing flower memory/shelf/reopen flow. Family and technical tasks use named tabs; artifacts and configuration remain available. Pages without approved complete scenes use honest contextual portraits or the book's own runtime illustration/character file. The optional presentation registry and shelf covers guard provenance, species/color and identity instead of forcing a static Bobo onto live uploads.

See [docs/r3/REPORT.md](docs/r3/REPORT.md) for the actual test results, optimization measurements, provenance, remaining limits and R4 recommendations. Root DESIGN.md records the adopted visual system; the earlier docs/r2/DESIGN.md remains the historical isolated benchmark. R4, a complete production asset set, paid provider calls and dependency additions remain outside scope. After accepting the completed R3 handoff, the user explicitly authorized committing and pushing the completed work under their verified Git identity.

## R4A preparation — 11 December 2026

The user approved R3 and authorized a separate Character Voice Benchmark and Voice Studio, reusing the approved art and visual system. R4A inspects existing audio, researches official provider capabilities, proposes seven character/narrator identities and ten delivery states, and exposes genuine saved references with truthful pending states. Casting remains subject to human listening approval. The configurable proposal is separate from the production cast; fixed toy/main voice and distinct supporting voice remain the rubric mode, while character narration is optional.

That R4A task did not authorize paid generation, new provider spending, full-library regeneration, R4B/R4C implementation, unnecessary dependencies, commits or pushes; its original task boundary is historical. Current publishing authorization is governed by [AGENTS.md](AGENTS.md) and the subsequent user instructions. Casting still needs human listening approval. See [VOICE-BIBLE.md](VOICE-BIBLE.md) and [R4A handoff](docs/r4a/README.md).

## Photo-to-book milestone — 11 December 2026

The user authorized implementing the discussed complete flow and delegated the final approach. The landing is a separate entry without the garden's application header. It keeps child name and age, accepts a JPEG/PNG/WebP upload up to 10 MB or camera capture, and shows the real source photo beside the generated character. Recognition supports the same five garden species and returns an honest unsupported-photo path rather than forcing a match. YOLO remains local; reference-photo appearance refinement and fallback are implemented but have no measured accuracy result yet.

The server preserves checkpoints between character creation and the explicit animal-naming step, then continues through the existing reviewed story, translation and audio pipeline. A failed or interrupted job can continue from saved work; reloading the site does not automatically start or reopen work. A ready book opens in the existing reader with its actual per-book name, artifacts, languages and narration. Returning readers get the landing, remembered local name/age, explicit job resume and read-again when available. The garden, authored demos, bookshelf, local completion flowers and R3 reader history remain available.

The live web profile [config/web.json](config/web.json) selects local YOLO, reference-photo generation, English/Vietnamese audio and the budget-oriented bonus set. [config/web-all-bonuses.json](config/web-all-bonuses.json) retains the explicit full optional path, including four-language audio, animation and required measured alignment. [config/demo-journey.json](config/demo-journey.json) uses prepared fixture art/story and local eSpeak for zero-paid flow verification. The user subsequently supplied a local key and authorized one live photo pilot. It completed with a reference-based dog named Bắp, four eight-page stories and 16 EN/VI recordings; the shared application estimate including retries was $0.54687865. Provider billing remains authoritative. See the [live verification record](docs/evidence/live-pilot/verification.json) for actual evidence and limits; this single run is not a scored batch or broad model-quality benchmark.

Local verification covered the production frontend in Edge at 1440×1000 and 390×844, including file input, a fake-camera capture, naming, readiness, actual local eSpeak playback/pause, reader navigation, four locale choices, return/read-again, opening recovery, personalized completion, immediate shelf/reopening and unsupported-photo recovery. The implementation checks passed 48 Python tests, 4 Node tests, TypeScript lint and the frontend build. A fresh full visual review returned `ship`. The completed live book was also opened at both sizes with its own image/name and actual EN/VI playback; that read-only check blocked all non-GET API requests. These checks are not a child usability study or pronunciation-quality certification. The new static entry plate has its own provenance and is never runtime generation evidence. See [DESIGN.md](DESIGN.md) for the retained system plus entry tokens and [flow handoff](docs/FLOW-REBUILD.md) for operational detail.

## Topic and runtime-scene follow-up — 12 December 2026

The naming step now combines the child's animal name with a native selector for the five shared localized topics. A ready book offers a new-adventure action that reuses the source photo and child profile, carries forward the animal name and suggests the next topic for confirmation. The completed book keeps its own topic; starting a different adventure creates a new job instead of changing an existing saved story. The shelf displays each available topic as ordinary localized metadata. Completed, unsupported and missing jobs no longer leave a stale resume action on the landing; unfinished work still requires an explicit resume.

New generated portraits, sprite assets and book scenes share `photo-faithful-2.5d-v2`. The source main animal retains visible identity and accessories only, with zero invented accessories. A supporting reference portrait, eight story-specific scene-plan entries and per-page reviewed scene-image generation are supported. The live web configuration enables illustrations and animation; these are settings and implemented paths, not completed-run evidence. The runtime reader shows actual per-page artwork when present, falls back to the book's own character artifact when absent, and uses one brief reduced-motion-aware arrival rather than stock character performance or implied video.

The 11 December pilot, costs, check counts and visual verdict above are historical evidence for that milestone. They do not certify this follow-up. Live testing of the new topic/art/scene path is ongoing; this record adds no API-quality, scene-quality, spending, accuracy or completion claim. Preserve checkpoints, audio caches, original assets and their existing provenance while corresponding run evidence is collected.
