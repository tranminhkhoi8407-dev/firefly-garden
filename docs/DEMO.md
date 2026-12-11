# Demo guide - under five minutes

Use the local results page with audio; a video is optional under the brief. Clearly state whether the visible output is an authored demo or a verified live run. Start the server before recording; do not spend most of the demo waiting for generation.

The offline garden has one prepared eight-page book per friend, with local eSpeak recordings in all four languages. `python scripts/verify_samples.py` decodes and verifies the packaged copies. Use `python scripts/export_demo.py --offline` to rebuild missing books without paid narration.

For the submission walkthrough, open **Tủ sách của bé** (Bookshelf) and pick one of the three [live results](RESULTS.md#three-complete-live-results). The bundled results play without a key and include the original run events, identity review and toy voice manifest. The reviewer can open the standalone viewer or download the ZIP in the adult inspector.

| Time | Show | Explain |
|---|---|---|
| 0:00-0:30 | Garden, five characters, skip/replay intro | Photo-to-story for ages 5-7; each friend has a value and a useful skill |
| 0:30-1:20 | Open book, play, auto-turn, pause/replay | One listening action, control remains with the child; word times come from measured speech |
| 1:20-2:00 | Keep page while switching VI/EN/FR/ES | Stable page/segment IDs, names/pronouns, pronunciation rules, old audio stops |
| 2:00-2:40 | Adult inspector and artifact links | Scan, prompt, review findings, before/after repair, back-translation, speaker manifest; disclose missing live evidence honestly |
| 2:40-3:25 | Previously prepared mixed batch and full-run log | Three inputs, separate outputs; unknown skip and one corrupt image do not stop the rest |
| 3:25-4:05 | Controlled interrupt/restart in terminal | Checksum-verified `resume_hit`, preserved paid outputs and audio cache |
| 4:05-4:45 | Real metrics, architecture PDF, Git history | Correct/total denominators include failures; reference+review consistency; continuous candidate-authored commits and AI disclosure |

Before recording a **live** submission demo, follow `docs/STATUS.md`. The committed fixture set deliberately has no fabricated model metrics, LLM repair screenshots, generated sprite evidence or paid voice quality claims.

Pronunciation listening checklist for live output: all canonical main/supporting names, location names, French pauses, Spanish questions/exclamations, Vietnamese tones; verify narrator/main stay fixed and supporting dialogue audibly changes. Check every page has a nonempty file and sensible duration. Inspect all four sprite frames, especially body color and accessories.
