# Implementation and evidence status

Updated 2026-12-11 (Asia/Bangkok). The [real scan run](evidence/scan/README.md) measured 8/8 known species, 8/8 colors and 2/2 unknown rejections. See [RESULTS.md](RESULTS.md) for reproducible runs and the state of the submission evidence.

**Working now:** Local garden with five prepared books, 160 eSpeak recordings, four-language reading, measured highlighting, auto-turn, flower bookshelf, adult upload and diagnostics, ZIP and standalone viewer.

| Requirement / bonus | Code or artifact | Verification state |
|---|---|---|
| Recognition, colors, unknown | `content.py`, `evaluation.py`, sourced manifest | Live evaluation of all ten labeled images completed |
| Runtime image generation | `ImageProvider`, character prompt/metadata/check | Adapter implemented; real output and correct color pending key |
| Four-frame animation | Sprite prompt, crop/GIF code, `IdentityCheck` | Implemented; real frame count/identity/poses pending key |
| Character consistency | Reference edit + visual comparison gate | Implemented; semantic review needs human spot check on real assets |
| Contextual poses | Story pose/expression → four selected sprite contexts | Implemented; live visuals pending |
| Story verify/repair | `checked_story`, retained versions/reviews | Bounded repair tested with injected critic findings; live narrative quality pending |
| Every-page illustrations | Eight identity-aware prompts in every output | Present in all five authored samples; prompts satisfy image-or-prompt bonus path |
| Translation review/repair | Structural rules + four semantic quality groups | Structural fixtures and repair contract tested; real FR/ES/VI fidelity pending |
| Back-translation differences | `BackTranslation` + per-target reports | Implemented; live evidence pending |
| EN/VI and FR/ES speech | Realtime and Azure adapters; four-language manifest | PCM/event/error contract tested; fixture files decoded; live voice quality pending |
| Supporting character voice | Speaker IDs, fixed alternate voice config | Fixture pitch differs; live distinct voice listening check pending |
| Measured word timing | Whisper mapping + UI highlights | eSpeak events and browser highlighting pass; real Whisper fixture diagnostic EN 89.47%, VI 36% (below gate). Commercial voice alignment remains pending |
| Resume | Dependency hashes + artifact checksums | Interrupted stage reuse and corruption recovery tests pass |
| Tool/model swap | Responses-compatible, Azure and ComfyUI adapters | Genuine adapters exist; external provider/GPU services not exercised |
| Story viewer | React + standalone result HTML | Desktop/mobile playback, switching, auto-turn and inspector pass |
| Clean setup and evidence | Lockfile, setup command, architecture/results/demo docs | Fresh-source setup and browser checks passed; latest Python suite has 26 passing tests |

Use the recorded page-level findings and full run logs to judge the live submission. Review sprite identity and story poses manually, and listen to pronunciation and the two voices in each language.
