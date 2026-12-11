# Results and reproducibility

Latest verification: **2026-12-11, Asia/Bangkok**. Environment: Windows x64, Python 3.12, and Node/Vite with committed dependency lockfiles.

## What has actually run

| Check | Observed result | Evidence |
|---|---|---|
| Python suite | **42 passed**, including explicit optional-stage failures and resume | `python -m pytest -q`; `tests/` |
| Python static checks | Passed | `python -m ruff check firefly tests scripts` |
| TypeScript + production build | Passed | `npm run build` in `frontend/` |
| Real browser flow | Passed at 1440px desktop and 390px mobile | [ui-check.json](ui-check.json), [screenshots](screenshots/) |
| Packaged demo | **5 authored books, 20 story JSON files, 160 decoded page audio files** | [sample-check.json](sample-check.json), `samples/demo/` |
| Page word counts | **17-24 English words/page**, below the 40-word limit | `scripts/verify_samples.py` |
| Demo audio length | **1357.19 seconds** across four languages and five books | Recorded eSpeak fixtures; every MP3 decoded successfully |
| Demo word timing coverage | Minimum **83.33%**, mean **96.41%** across fixture pages | eSpeak word events mapped to original display words |
| Free preflight | Local alignment package and Whisper small weights prepared | `python -m firefly doctor --config config/submission.json --prepare-alignment` |
| Clean checkout setup | Passed from a fresh Git archive, new virtualenv and new frontend dependencies; zero key | [clean-check.json](clean-check.json); initial full setup/check took 113.6 s on this host |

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

See the [dataset and run evidence](evidence/scan/README.md). The evaluator includes API failures in the denominator when present. The ten labeled photos cover all five colors and species; the two out-of-scope images are horses. The 0.75 confidence threshold has not been calibrated on a separate set.

The [alternate config](../config/alternate-text.json) changed the LLM from `gpt-5.4-mini` to `gpt-5.4-nano` without code changes. [A real scan of the rabbit](evidence/model-swap/scan.json) returned rabbit/white and was [stopped after the scan checkpoint](evidence/model-swap/status.json).

## Complete the live evidence

1. Set the key locally and install the alignment extra; run `doctor` without paid requests.
2. Run one photo with `config/all-bonuses.json`. Inspect the generated character, four sprite frames, story causality, every translation, pronunciation and voice roles. Inspect real alignment coverage.
3. Resume the same output directory with the full three-photo command. Keep its budget ledger, all files, per-step/TTS logs, quality versions/reviews and back-translations. Do not erase cost history to bypass the ceiling.
4. Run the real recognition evaluator, update the table with correct/total figures and errors, and document actual costs and latency. Expand/validate the dataset if time permits.
5. Use the results page with real audio or record the [under-five-minute demo](DEMO.md). Preserve the AI tools declaration. Only then describe the live deliverables as complete.

See [STATUS.md](STATUS.md) for the status of each bonus and [ARCHITECTURE.pdf](ARCHITECTURE.pdf) for the two-page design handoff.
