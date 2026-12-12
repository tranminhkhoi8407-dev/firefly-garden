# Results and reproducibility

> **Which pipeline produced these numbers.** The live scan table used the vision-API scan, the method of the current default profile (`config/submission-lite.json`), which now adds a second appearance review of the photo. The three complete books were generated on 2026-12-11 with earlier story and art prompts (flat watercolor portraits, older slogan rules); `scripts/rebuild_library.py` regenerates them with the current photo-faithful 2.5D pipeline. Update this page after that run.

Latest verification: **2026-12-11, Asia/Bangkok**. Environment: Windows x64, Python 3.12, and Node/Vite with committed dependency lockfiles.

## What has actually run

| Check | Observed result | Evidence |
|---|---|---|
| Python suite | **43 passed**, including optional-stage failure, resume and page-context word alignment | `python -m pytest -q` |
| Python static checks | Passed | `python -m ruff check firefly tests scripts` |
| TypeScript + production build | Passed | `npm run build` in `frontend/` |
| Real browser flow | Passed at 1440px desktop and 390px mobile | [ui-check.json](ui-check.json), [screenshots](screenshots/) |
| Packaged demo | **5 authored books, 20 story JSON files, 160 decoded page audio files** | [sample-check.json](sample-check.json), `samples/demo/` |
| Page word counts | **17-24 English words/page**, below the 40-word limit | `scripts/verify_samples.py` |
| Demo audio length | **1357.19 seconds** across four languages and five books | Recorded eSpeak fixtures; every MP3 decoded successfully |
| Demo word timing coverage | Minimum **83.33%**, mean **96.41%** across fixture pages | eSpeak word events mapped to original display words |
| Free preflight | Local Whisper small and base weights available | `python -m firefly doctor --config config/submission.json --prepare-alignment` |
| Clean checkout setup | Passed from a fresh Git archive with a new virtualenv, new frontend dependencies and no API key. All five books were ready. | [clean-check.json](clean-check.json) |

[An earlier Whisper base diagnostic](alignment-check.json) mapped **89.47%** of English and **36%** of Vietnamese display words on one eSpeak page per locale. The submission profile uses Whisper small and publishes exact counts of words with measured intervals. Audio cache permits changing the alignment model without paying to synthesize the same speech again.

The browser check performs the user actions: skip intro, choose a friend, wait for the automatic job, listen to a real audio file, observe highlighted words, seek near the end and verify automatic page-two playback, change language and verify pause, finish page eight, see a persisted flower, check mobile overflow and open the adult inspector. It asserts no browser runtime error. Screenshots were visually inspected.

Python tests cover schema requests, usage reconciliation, unknown handling, bounded/redacted retries, story structure, injected review/repair, pronunciation boundaries and measured token mapping, budget reservation, corrupted checkpoint recovery, mixed-input isolation, Realtime PCM/event handling, empty audio rejection, four eSpeak locales, validated uploads and API access/origin controls. The additional live-orchestration contract test traverses scan, character, story, all translation reviews, back-translation, reference sprites, four-language audio and resume with explicit fake providers. It caught a prompt-variable naming collision before any paid run. Shared-ledger checks prevent a separate output folder from resetting the live spending estimate. Provider tests do not prove account access or model quality.

## Live scan and model switch

| Real recognition metric | Result |
|---|---|
| Supported-species accuracy | **8/8** |
| Color accuracy on known species | **8/8** |
| Joint species/color accuracy | **8/8** |
| Unknown rejection rate | **2/2** |
| API errors | **0/10** |
| Total scan request latency | **32.234 s** across 10 successful requests |

See the [dataset and run evidence](evidence/scan/README.md). The evaluator includes API failures in the denominator when present. The ten labeled photos cover all five colors and species. Both out-of-scope images are horses. A later scan of the same ambiguously colored tortoise returned black instead of the labeled brown, so the first run's score should be treated as a small-set observation. The 0.75 confidence threshold has not been calibrated on a separate set.

The [alternate config](../config/alternate-text.json) changed the LLM from `gpt-5.4-mini` to `gpt-5.4-nano` without code changes. [A real scan of the rabbit](evidence/model-swap/scan.json) returned rabbit/white and was [stopped after the scan checkpoint](evidence/model-swap/status.json).

## Three complete live results

Each included output has a real scan, generated image, four-frame context sprite, an eight-page story in EN/VI/FR/ES, eight illustration prompts, three back-translation reports, and 32 genuine OpenAI Realtime page recordings. The fixed toy/main voice is `marin` and supporting dialogue uses `cedar`. The results are playable from the offline app bookshelf after setup, including without API credentials.

| Input | Art and narration | Outstanding review |
|---|---|---|
| Rabbit / white | [Result](../samples/live/rabbit-white-7183966ba3-live/result.json), [sprite check](../samples/live/rabbit-white-7183966ba3-live/sprites-check.json), [log](../samples/live/rabbit-white-7183966ba3-live/events.jsonl) | [French semantic findings](../samples/live/rabbit-white-7183966ba3-live/quality/fr-FR/result.json) |
| Cat / orange | [Result](../samples/live/cat-orange-9faf561ee4-live/result.json), [sprite check](../samples/live/cat-orange-9faf561ee4-live/sprites-check.json), [log](../samples/live/cat-orange-9faf561ee4-live/events.jsonl) | [Spanish semantic findings](../samples/live/cat-orange-9faf561ee4-live/quality/es-ES/result.json) and [one Spanish word without a measured interval](../samples/live/cat-orange-9faf561ee4-live/timing-check.json) |
| Dog / brown | [Result](../samples/live/dog-brown-746a342ce5-live/result.json), [sprite check](../samples/live/dog-brown-746a342ce5-live/sprites-check.json), [log](../samples/live/dog-brown-746a342ce5-live/events.jsonl) | [Vietnamese semantic findings](../samples/live/dog-brown-746a342ce5-live/quality/vi/result.json) |

Additional live character checks reached the image checkpoint for [yellow duck](evidence/character-coverage/duck-yellow/character-check.json) and [dark-shell turtle](evidence/character-coverage/turtle-scan/character-check.json). These supplement the three full runs. The turtle image follows the color returned by that scan.

The English revisions for Mimi and Bobo passed after [two](../samples/live/rabbit-white-7183966ba3-live/quality/en/result.json) and [one](../samples/live/dog-brown-746a342ce5-live/quality/en/result.json) rounds respectively. All nine translations ran through review and back-translation. Six passed semantic review. Three kept readable drafts with outstanding findings after the repair limit. Readability validation and automated review leave room for human evaluation of translation and pronunciation.

All **96 published audio clips decoded**. Of **3,490 lexical words**, **3,489** have measured start and end intervals. The Spanish article `El` on the cat's page 5 remains unmatched. The pipeline recovered intervals by decoding the real page waveform with surrounding context when isolated segments were ambiguous. The reader skips unmatched words.

The live work began with a rabbit pilot, continued with separately checkpointed cat and dog jobs, and then ran **one CLI invocation with all three inputs** from those checkpoints. The final batch reported 3 complete, 0 failed, 0 interrupted and made no new TTS requests. Original checkpoints and audio caches stay in the working output directories. The packaged MP3s are offline review copies with measured timings and decode/hash checks. See the [batch summary](../samples/live/batch-summary.json) and [submission verification](evidence/submission-check.json).

The shared ledger increased by about **$1.66 estimated** during the scan, pipeline runs, retries and checks described here. It ended at about **$2.20 estimated cumulative** against the $4 application ceiling. Use the provider dashboard for actual billing.

See [STATUS.md](STATUS.md) for the status of each bonus and [ARCHITECTURE.pdf](ARCHITECTURE.pdf) for the two-page design handoff.
