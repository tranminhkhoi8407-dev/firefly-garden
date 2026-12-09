# Results and reproducibility

Verification date: **2026-12-09, Asia/Bangkok**. Environment: Windows x64, Python 3.12.10, Node 24.15, npm 12.2. Dependency versions are pinned in `requirements.lock` and `frontend/package-lock.json`.

## What has actually run

| Check | Observed result | Evidence |
|---|---|---|
| Python suite | **26 passed**; the base-only clean environment emits an upstream TestClient deprecation warning | `python -m pytest -q`; `tests/` |
| Python static checks | Passed | `python -m ruff check firefly tests scripts` |
| TypeScript + production build | Passed | `npm run build` in `frontend/` |
| Real browser flow | Passed at 1440px desktop and 390px mobile | [ui-check.json](ui-check.json), [screenshots](screenshots/) |
| Packaged results | **3 books, 12 story JSON files, 96 decoded page audio files** | [sample-check.json](sample-check.json), `samples/demo/` |
| Page word counts | **17-24 English words/page**, below the 40-word limit | `scripts/verify_samples.py` |
| Audio length | **813.6 seconds** across four languages and three books | Recorded eSpeak fixtures; every MP3 decoded successfully |
| Measured word coverage | Minimum **83.33%**, mean **96.54%** across fixture pages | Real eSpeak word events, mapped to original display words |
| Free preflight | Demo ready; live correctly reports the missing key; local alignment package and weights prepared | `python -m firefly doctor --config config/demo.json` |
| Clean checkout setup | Passed from a fresh Git archive, new virtualenv and new frontend dependencies; zero key | [clean-check.json](clean-check.json); initial full setup/check took 113.6 s on this host |

A real local Whisper diagnostic on one eSpeak page per locale produced **89.47% English** and **36% Vietnamese** mapped coverage. See [alignment-check.json](alignment-check.json). This tests the actual ASR/decoder/mapping component, not commercial narration quality. The Vietnamese fixture fails the live 80% acceptance gate; a live voice pilot is required. Audio cache permits changing the alignment model and resuming without another paid speech call. The decoder uses bundled ffmpeg to produce 16 kHz samples, avoiding the observed PyAV keyword incompatibility.

The browser check performs the user actions: skip intro, choose a friend, wait for the automatic job, listen to a real audio file, observe highlighted words, seek near the end and verify automatic page-two playback, change language and verify pause, finish page eight, see a persisted flower, check mobile overflow and open the adult inspector. It asserts no browser runtime error. Screenshots were visually inspected.

Python tests cover schema requests, usage reconciliation, unknown handling, bounded/redacted retries, story structure, injected review/repair, pronunciation boundaries and measured token mapping, budget reservation, corrupted checkpoint recovery, mixed-input isolation, Realtime PCM/event handling, empty audio rejection, four eSpeak locales, validated uploads and API access/origin controls. The additional live-orchestration contract test traverses scan, character, story, all translation reviews, back-translation, reference sprites, four-language audio and resume with explicit fake providers. It caught a prompt-variable naming collision before any paid run. Shared-ledger checks prevent a separate output folder from resetting the live spending estimate. Provider tests do not prove account access or model quality.

## Evidence that is still missing

No user API key was available, so **paid API calls = 0**. All committed books are clearly marked **authored demo**. Static artwork, deterministic story fixtures and eSpeak audio do not demonstrate runtime AI generation, commercial TTS quality, real semantic repair, sprite consistency or model recognition accuracy.

| Real recognition metric | Result |
|---|---|
| Supported-species accuracy | Not measured |
| Color accuracy on known species | Not measured |
| Joint species/color accuracy | Not measured |
| Unknown rejection rate | Not measured |
| Live latency and paid usage | Not measured |

The evaluator refuses fixture mode. After setting `.env`, run the evaluation command in the README; retain `metrics.json`, its per-image predictions and `events.jsonl`. Its denominators include API failures. Report ambiguous labels separately as a diagnostic, without silently excluding difficult examples. Ten hand-labeled photos are a small diagnostic set and do not establish generalization. The 0.75 confidence threshold has not been calibrated on a separate validation set.

## Complete the live evidence

1. Set the key locally and install the alignment extra; run `doctor` without paid requests.
2. Run one photo with `config/all-bonuses.json`. Inspect the generated character, four sprite frames, story causality, every translation, pronunciation and voice roles. Inspect real alignment coverage.
3. Resume the same output directory with the full three-photo command. Keep its budget ledger, all files, per-step/TTS logs, quality versions/reviews and back-translations. Do not erase cost history to bypass the ceiling.
4. Run the real recognition evaluator, update the table with correct/total figures and errors, and document actual costs and latency. Expand/validate the dataset if time permits.
5. Use the results page with real audio or record the [under-five-minute demo](DEMO.md). Preserve the AI tools declaration. Only then describe the live deliverables as complete.

See [STATUS.md](STATUS.md) for the status of each bonus and [ARCHITECTURE.pdf](ARCHITECTURE.pdf) for the two-page design handoff.
