# Photo-to-book rebuild

The authorized product flow is: standalone landing (child name and age 5–7, camera/upload) → animal detection → reference-based character → child names animal → story → four translations → page audio → reader/bookshelf. Returning users see the landing with their remembered profile and a read-again action.

## Worker milestone

The original Python pipeline was recovered from commit `04a8fc2`, preserving its prompts, provider adapters, budget ledger, hash checkpoints, audio cache, reviews, bounded repairs and CLI. Express queues web work through a private filesystem bridge, with a distinct book instance per journey. Naming resumes the character checkpoint. A per-book world file carries custom localized names; canonical batch runs retain the configured name list.

`config/web.json` uses local YOLO Open Images weights for species/crop detection, a separate photo appearance review for visible details and dominant body color, and reference-image editing (`gpt-image-2.6-sunburst`). The photo and character are compared before story generation. Unknown or conflicting identities stop the journey. Generated books contain eight pages, two characters, five configured areas, four story languages, and core EN/VI audio. Full bonus profiles remain available through the CLI; optional extra companion narration is disabled in the web profile to preserve budget.

The Node API has create/status/character/continue routes under `/api/journeys`. Process restarts mark unfinished work interrupted; retry reuses verified artifacts. Missing dependencies/credentials are reported before paid work. Keys stay in environment variables, never request JSON or browser bundles.

## Checked evidence and limits

- 41 Python tests pass, including fake-provider reference/name/resume contracts and recovered failure/budget/provider tests. Fake providers do not establish model quality.
- Node tests run development/production servers and a real offline eSpeak fixture journey through the name gate, four-language book and audio delivery. This is authored fixture UX evidence.
- A real local YOLO baseline on the existing 10 labeled images is saved in `evidence/yolo-baseline/metrics.json`: known species 6/8, color 3/8, unknown rejection 2/2. Both duck photos were rejected. No training or threshold tuning was performed on this set. These small-set numbers are not hidden-set accuracy; the crop-color heuristic is weak. The optional vision refinement has not been measured without credentials.
- No paid OpenAI image/story/translation/TTS request was made for this milestone. Live identity fidelity, custom-name pronunciation, quality, latency and total cost require a one-photo pilot with a local key. Provider billing remains authoritative.
- Existing 11-page/ensemble authored demos are preserved as presentation material. Playback readiness is separate from the strict eight-page/two-character validator; these demos do not certify rubric compliance.

The UI milestone follows this worker milestone. AI assistance remains disclosed in `AI_TOOLS.md`.
