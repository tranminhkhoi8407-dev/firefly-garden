# Implementation and evidence status

Updated 2026-12-11 (Asia/Bangkok). The [real scan run](evidence/scan/README.md) measured 8/8 known species, 8/8 colors and 2/2 unknown rejections. See [RESULTS.md](RESULTS.md) for reproducible runs and the state of the submission evidence.

**Working now:** Local garden with five prepared books, 160 eSpeak recordings, four-language reading, measured highlighting, auto-turn, flower bookshelf, adult upload and diagnostics, ZIP and standalone viewer.

| Requirement / bonus | Code or artifact | Verification state |
|---|---|---|
| Recognition, colors, unknown | `content.py`, `evaluation.py`, sourced manifest | Live evaluation of all ten labeled images completed |
| Runtime image generation | `ImageProvider`, character prompt/metadata/check | Five main species reached a real image checkpoint. Three are in the full live batch. |
| Four-frame animation | Sprite prompt, crop/GIF code, `IdentityCheck` | All three live GIFs decoded with four frames. |
| Character consistency | Reference edit and visual comparison | Saved reference/sprite pairs and identity reports for all three live books. |
| Contextual poses | Four selected story contexts per sprite | The saved visual reports passed the defined checks. |
| Story verify/repair | `checked_story` and retained versions | The three English stories passed. Mimi and Bobo have live before/after versions. |
| Every-page illustrations | Identity-aware prompt per page | Eight prompts in each live result. The rubric accepts the prompt option. |
| Translation review/repair | Four quality groups and a bounded repair loop | Six of nine passed semantic review. Three outstanding reports are retained with the books. |
| Back-translation differences | Separate per-target comparison | All nine live reports contain eight pages and an explicit set of meaning differences. |
| EN/VI and FR/ES speech | OpenAI Realtime and page manifests | 96 live recordings decoded. Native-speaker pronunciation review remains open. |
| Supporting character voice | Speaker IDs and fixed alternate voice | All live books route toy/main to `marin` and supporting dialogue to `cedar`. |
| Measured word timing | Whisper and reader highlighting | 3,489 of 3,490 lexical words have measured intervals. One Spanish article remains unmatched. |
| Resume | Dependency hashes and artifact checksums | Final one-command batch reused completed stages for three photos. Recovery and corruption tests pass. |
| Tool/model swap | `config/alternate-text.json` | A real scan ran with `gpt-5.4-nano` via config alone. |
| Story viewer | React and standalone result HTML | Desktop/mobile demo checks and offline playback of a real result passed. |
| Clean setup and evidence | Lockfiles, setup, architecture, results and logs | Fresh-source setup without a key and Python suite of 43 tests passed. |

Use the recorded page-level findings and full run logs to judge the live submission. Review sprite identity and story poses manually, and listen to pronunciation and the two voices in each language.
