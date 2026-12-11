# Audition matrix and available recordings

All candidates are provisional; production approvals are false and listening scores are null. Full42-row role ×language ×3candidate matrix: [audition-matrix.json](audition-matrix.json). Each role has two documented OpenAI built-in voice proposals and one original ElevenLabs Voice Design (no ID yet). Azure's two VI stock voices are language controls, not seven distinct cast identities.

| Role | A | B | C | VI reference now | EN neural |
| --- | --- | --- | --- | --- | --- |
| Bobo | ash | sage | original ElevenLabs design | Bobo ash / Tilo sage | Not generated |
| Nori | shimmer | coral | original ElevenLabs design | Nori shimmer / Mimi coral | Not generated |
| Mimi | coral | shimmer | original ElevenLabs design | Mimi coral / Nori shimmer | Not generated |
| Lulu | verse | coral | original ElevenLabs design | Lulu verse / Mimi coral | Not generated |
| Tilo | sage | ash | original ElevenLabs design | Tilo sage / Bobo ash | Not generated |
| Pip | cedar | verse | original ElevenLabs design | No cedar take; Lulu verse reference | Not generated |
| Toy Narrator | marin | sage | original ElevenLabs design | Marin guidance / Tilo sage, different scripts | Not generated |

The old common-script recordings have different role-specific delivery. Cross-role references can inform timbre preference; they do not establish performance quality under new direction. A different-script pair is labeled unsuitable for fair A/B judgment. New R4A VI/EN scripts and all10emotion takes remain unrecorded. Emotion selection changes direction, never saved audio.

## Ten genuine saved files

- Five native OpenAI VI auditions,8.3–9.1seconds; exact model/transcripts from `narration/voices.json`.
- One saved VI marin guidance file; per-file model absent from its manifest and not invented.
- Four eSpeak page controls: Bobo page2 and Pip page6, EN/VI. Each includes dialogue and narration; these are not isolated neural character performances.

`frontend/public/voice-studio/catalog.json` carries paths, hashes, decoded duration/peak/RMS/full-scale fraction and timing source. Four MP3s are copied byte-for-byte for isolated delivery. Originals remain unchanged; no paid audio was produced.

Use the [Voice Bible rubric](../../VOICE-BIBLE.md#listening-protocol-and-rubric), save local observations and export JSON for a later approval decision. VI-only neural references cannot establish cross-language suitability.
