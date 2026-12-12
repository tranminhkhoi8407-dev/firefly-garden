# Photo-to-book rebuild

The authorized product flow is: standalone landing (child name and age 5–7, camera/upload) → animal detection → reference-based character → child names animal → story → four translations → page audio → reader/bookshelf. Returning users see the landing with their remembered profile and a read-again action.

**Current extension:** naming now includes five topics; a new adventure reuses the same photo/portrait. Each new book has eight scenes along a two- or three-area route, a supporting portrait, two-reference 2.5D illustrations and four contextual pose frames. [Dated verification](evidence/2_5d-20261212/README.md) records the actual completed book, second English story and checked limits. Paid calls are paused after the user's $0.06 balance report; existing artifacts remain available without API credit. Earlier milestones below retain their historical counts and costs.

## Worker milestone

The original Python pipeline was recovered from commit `04a8fc2`, preserving its prompts, provider adapters, budget ledger, hash checkpoints, audio cache, reviews, bounded repairs and CLI. Express queues web work through a private filesystem bridge, with a distinct book instance per journey. Naming resumes the character checkpoint. A per-book world file carries custom localized names; canonical batch runs retain the configured name list.

`config/web.json` uses local YOLO Open Images weights for species/crop detection, a separate photo appearance review for visible details and dominant body color, and reference-image editing (`gpt-image-2.6-sunburst`). The photo and character are compared before story generation. Unknown or conflicting identities stop the journey. Generated books contain eight pages, two characters, five configured areas, four story languages, and core EN/VI audio. Full bonus profiles remain available through the CLI; optional extra companion narration is disabled in the web profile to preserve budget.

The Node API has create/status/character/continue routes under `/api/journeys`. Process restarts mark unfinished work interrupted; retry reuses verified artifacts. Missing dependencies/credentials are reported before paid work. Keys stay in environment variables, never request JSON or browser bundles.

## Checked evidence and limits

- The worker milestone passed 42 Python tests, including fake-provider reference/name/resume contracts and recovered failure/budget/provider tests. The completed entry/pilot fixes pass 48. Fake providers do not establish model quality.
- Node tests run development/production servers and a real offline eSpeak fixture journey through the name gate, four-language book and audio delivery. This is authored fixture UX evidence.
- A real local YOLO baseline on the existing 10 labeled images is saved in `evidence/yolo-baseline/metrics.json`: known species 6/8, color 3/8, unknown rejection 2/2. Both duck photos were rejected. No training or threshold tuning was performed on this set. These small-set numbers are not hidden-set accuracy; the crop-color heuristic is weak. The optional vision refinement/fallback has not been measured without credentials. Reference review can recover an in-palette animal after a YOLO unknown; disagreements between two known species stop for a clearer photo. Raw YOLO predictions remain separate from refined results.
- No paid OpenAI request was made for the original worker milestone. The subsequent user-authorized one-photo live pilot is recorded separately below. Provider billing remains authoritative.
- Existing 11-page/ensemble authored demos are preserved as presentation material. Playback readiness is separate from the strict eight-page/two-character validator; these demos do not certify rubric compliance.

## Entry and reader milestone

The standalone entry now implements name, age 5–7, file upload, live camera capture, original-photo/character comparison, animal naming, processing, ready and recovery states. Returning users stay on the entry with remembered profile and a read-again action. The shared app navigation is not rendered on entry/name/progress screens; Voice Studio is in the adult area. Static entry illustrations have separate provenance and are never substituted for a new character.

The reader consumes the per-book world/names and its own character/illustration artifacts. A strict sample registration prevents even a matching story beat from replacing newly created artwork. Recordings require a manifest text match. Missing FR/ES recordings may use browser voices; the reader does not prefetch paid TTS or fabricate word positions. The web profile produces core EN/VI audio; `web-all-bonuses.json` enables FR/ES, measured local alignment and sprites after additional local setup.

Four Node tests pass for startup/API/idempotency/name preservation and presentation isolation. `npm run lint` and `npm run build` pass. `scripts/check_flow.py` passes against the explicitly authored production demo on Edge via Playwright (Browser plugin unavailable), at 1440×1000 and 390×844. It verifies standalone entry, camera capture, upload, profile/age, name gate, own artifact, real local eSpeak playback/pause, page navigation, four locales, opening recovery, personalized completion, immediate bookshelf/reopening, returning user, unknown handling, no horizontal overflow and no console/runtime errors. These are UX/fixture checks, not live model quality evidence. A three-photo authored CLI batch also completed without paid API calls. A fresh full visual finish review of all six desktop/mobile states returned `ship`.

The design reference and rendered captures were compared for composition, header separation, cream/forest/gold palette, typography, name/age/upload/action hierarchy and image placement. Mobile deliberately prioritizes the form and moves the static illustration below it. Camera controls, sample-photo disclosure and fixture notices are functional additions to the design reference, not generated UI imagery.

AI assistance remains disclosed in `AI_TOOLS.md`.

## Authorized live pilot — 2026-12-12 (Asia/Bangkok)

After the user supplied `OPENAI_API_KEY` locally and authorized one photo, the brown/tan dog fixture photo completed as `book-3381776cf4366c41db942537`, named **Bắp** for a six-year-old reader. The generated image uses the actual photo reference, retaining its black mask/nose, cream muzzle blaze, ear silhouette and curled tail. It adds a small green collar. This is a one-image spot check, not an accuracy benchmark; the user's illustrative red-nose case was not tested.

The live run exposed and fixed unfilled critic variables, full-story repairs repeatedly copying an overlong page, translation of machine identity fields, literal replacement of approved localized slogans and ambiguous back-translation locale metadata. The writer now records raw and normalized versions, repairs only flagged English pages when length is the sole issue, and rechecks the complete story. Canonical names/slogans and immutable translation identity are code-owned; semantic text still goes through bounded review. Previous failed versions remain locally archived. Core main/narrator speech keeps the same configured voice; the optional character-narration cast remains separate. Atomic JSON replacement tolerates brief Windows reader locks without re-running a paid step.

The finished pilot has eight pages in EN/fr-FR/es-ES/VI. English page word counts are **39, 30, 36, 31, 30, 28, 30, 40**. All four pass deterministic checks and the configured semantic review. Back-translation reports are retained as fallible diagnostics, including Spanish claims about missing lines in its own back translation despite the source/target slogan segments being present. These reports do not prove native quality.

All **16 EN/VI WAV files** are nonempty 24kHz mono PCM with manifest durations checked against the actual files. Fixed main/narrator voice is `marin`, supporting voice `cedar`. The web profile has no measured word intervals; it reports timing unavailable. Edge playback/pause, four story locales, actual book image/name and overflow checks passed on desktop/mobile without console errors. This does not certify subjective voice quality or custom-name pronunciation; listen to the samples.

The shared application ledger records **$0.54687865 over 78 calls**, including failed drafts and retries. Provider billing is authoritative. The image checkpoint and repeated speech segments were reused. No live three-photo batch, FR/ES provider narration, sprites or measured alignment was run under this one-photo authorization.

Review the [verification record](evidence/live-pilot/verification.json), [generated character](evidence/live-pilot/character.png), [English sample](evidence/live-pilot/audio/en/page-01.wav), [Vietnamese sample](evidence/live-pilot/audio/vi/page-01.wav), story JSON, latest review versions and timestamped run log in that evidence directory. The full book, prior attempts, checkpoints and audio cache remain in ignored `outputs/`.
