> **Archived record.** This page describes an earlier state of the project and is kept for history only. The current setup and run instructions are in the [README Quickstart](../README.md#quickstart-the-one-command-pipeline); current measured results are in [RESULTS.md](RESULTS.md).

# Implementation and evidence status

Historical 2026-12-09 record below. The restored Node/Python flow, current checks and authorized live pilot are recorded in [FLOW-REBUILD.md](FLOW-REBUILD.md); earlier missing-key and zero-paid statements below describe their original date only.

Updated 2026-12-09 (Asia/Bangkok). No OpenAI key was supplied during development. No paid user API calls have been made.

**Working now:** Windows local app, five original characters, licensed source photos, intro/contextual guide, automatic fixture jobs, four-language reader, 96 recorded eSpeak page clips, measured highlighting, auto-turn, flower bookshelf, adult uploads/diagnostics, ZIP and standalone viewer. Python and browser checks are recorded in [RESULTS.md](RESULTS.md).

| Requirement / bonus | Code or artifact | Verification state |
|---|---|---|
| Recognition, colors, unknown | `content.py`, `evaluation.py`, sourced manifest | Schema/unknown/rejection tests pass; real scan accuracy pending key |
| Runtime image generation | `ImageProvider`, character prompt/metadata/check | Adapter implemented; real output and correct color pending key |
| Four-frame animation | Sprite prompt, crop/GIF code, `IdentityCheck` | Implemented; real frame count/identity/poses pending key |
| Character consistency | Reference edit + visual comparison gate | Implemented; semantic review needs human spot check on real assets |
| Contextual poses | Story pose/expression → four selected sprite contexts | Implemented; live visuals pending |
| Story verify/repair | `checked_story`, retained versions/reviews | Bounded repair tested with injected critic findings; live narrative quality pending |
| Every-page illustrations | Eight identity-aware prompts in every output | Present in all three samples; prompts satisfy image-or-prompt bonus path |
| Translation review/repair | Structural rules + four semantic quality groups | Structural fixtures and repair contract tested; real FR/ES/VI fidelity pending |
| Back-translation differences | `BackTranslation` + per-target reports | Implemented; live evidence pending |
| EN/VI and FR/ES speech | Realtime and Azure adapters; four-language manifest | PCM/event/error contract tested; fixture files decoded; live voice quality pending |
| Supporting character voice | Speaker IDs, fixed alternate voice config | Fixture pitch differs; live distinct voice listening check pending |
| Measured word timing | Whisper mapping + UI highlights | eSpeak events and browser highlighting pass; real Whisper fixture diagnostic EN 89.47%, VI 36% (below gate). Commercial voice alignment remains pending |
| Resume | Dependency hashes + artifact checksums | Interrupted stage reuse and corruption recovery tests pass |
| Tool/model swap | Responses-compatible, Azure and ComfyUI adapters | Genuine adapters exist; external provider/GPU services not exercised |
| Story viewer | React + standalone result HTML | Desktop/mobile playback, switching, auto-turn and inspector pass |
| Clean setup and evidence | Lockfile, setup command, architecture/results/demo docs | Fresh-source setup and browser checks passed; latest Python suite has 26 passing tests |

Before final submission: run real scan evaluation, one-photo quality/pronunciation pilot, then the three-photo full live batch; inspect sprite consistency and all four languages, listen to names and the two voices, export real artifacts/logs and update the results. Do not substitute fixture outputs for these missing live deliverables. No score or hidden-test accuracy is promised.
