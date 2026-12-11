# Current audio system audit

Source inspected: PRODUCT.md, requirements map, R2 Art Bible, R3 Report, `audio.py`, `demo_audio.py`, `neural_demo_audio.py`, `voice_cast.py`, `pronunciation.py`, `storage.py`, pipeline/server/reader, voice prompt/config/world JSON, Bobo story JSON in four languages and saved manifests. No API-key value was displayed or placed in a new file.

| Boundary | Actual implementation |
| --- | --- |
| Paid adapters | `VoiceProvider`: OpenAI Realtime WebSocket, configurable model (currently `gpt-realtime-2.1-mini`); Azure Speech REST/SSML, model label `azure-neural` with voice names. No Speech API or ElevenLabs adapter. |
| Live roles | Fixed narrator/toy mapping by language; supporting voice bonus; optional native-main companion manifest for OpenAI. R4A corrects fixed-mode main-dialogue casting. |
| Demo | Authored story fixtures. `demo-espeak.json` selects local eSpeak, no provider network; `demo.json` requests preprepared neural assets but forbids generation; `demo-prepare.json` permits paid preparation and MUST NOT be run without separate approval. |
| Saved audition clips | Five VI OpenAI WAVs and one selected VI guidance MP3 exposed in Studio; existing five-voice page retained. Model explicitly unknown where a per-file guidance receipt is absent. |
| TTS speed | Configured 0.85 postprocessing via ffmpeg `atempo`; PCM mono24kHz. eSpeak uses local22.05kHz and fixed135 rate with toy/support pitch roles. |
| Text/aliases | Longest bounded aliases from canonical world names; retained mapping from spoken tokens to original display words. Original displayed stories untouched. |
| Cache | Content-addressed text, voice, delivery, voice config, prompt and pronunciation version; metadata/checksum verification. Companion retains native audio when proof matches, else explicitly labeled pitch/tempo/EQ fallback. |
| Validation | Nonempty monoPCM16, sample rate and plausible duration; neural fixture transcript similarity; no inference that plausible duration proves pronunciation. |
| Timing | eSpeak callbacks; local Whisper measured recognition intervals and display mapping. Coverage checks where required. No equal-duration word spacing. Existing fallback time-stretch scales measured intervals and labels it; not visemes. |
| Manifests | One assembled file per page/language, text/spoken_text/file/duration/voices/words/timing_source/coverage/valid. Structured story speaker/segment IDs remain separate. Companion manifest does not replace the standard one. |
| Automation | CLI batch pipeline and `export_demo.py`, checkpoints, content hashes, retries, failure isolation, logs. R4A adds a local-only catalog preparation command; no paid generation entry point is added. |
| Budget | Shared process/file-locked `Budget`, reserve before OpenAI attempts, reconcile known usage, unknown outcomes stay charged. Default application ceiling$4 with external provider billing authoritative. Azure currently reserves$0 and reports external billing: it is NOT capped by the OpenAI ledger. |
| Configuration | `OPENAI_API_KEY`, `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, optional ledger override. `.env` remains ignored. ElevenLabs has no configured adapter or credential path here. Key presence is not proof of credit, access or model availability. |

## Why the current experience can sound unsuitable

These are **source-based engineering hypotheses**, not listening observations. The eSpeak reference is a local synthesizer with fixed rate/role pitch and no semantic emotional direction. It can demonstrate playback and timing but is not a professional character performance. The optional pitch/EQ companion path processes the same base recording rather than casting an original voice; it can alter natural prosody, especially without formant-preserving processing. Native OpenAI takes avoid that path, but the current prompts are broad character descriptions without a scene-by-scene emotion plan. Post-slowing every output can affect phrasing; only matched listening can establish whether it helps.

Pip has no native profile in the current five-character cast, so supporting dialogue uses a generic fixed supporting voice. No cross-language identity or native-speaker tone review is recorded. The alignment normalizer intentionally strips accents to match words; this cannot detect Vietnamese tone errors. The old Bobo audition transcript spells “Đom Đom” while the supplied script has “Đom Đóm”. That is a **transcript discrepancy**, not proof of the acoustic tone error: flagged for a Vietnamese listener.

## Actual observations and limits

R4A decodes ten existing files and reports actual duration, peak, RMS and full-scale sample fraction with hashes. Browser checks verify real file playback, pause/replay, single active source, local preferences, errors and responsive layout. **No perceptual naturalness, emotional quality, child comprehension or lexical-tone scores have been assigned.** Official web samples were located, not subjected to a claimed listening test.

The local ledger snapshot before work contained94 entries totaling approximately$0.5357424 estimated committed. This is an application-file observation, not an account balance or proof that~$4.46 remains from the user's original credit. R4A leaves that ledger and all original audio/cache/checkpoint files unchanged.

The fixed-mode correction changes new synthesis routing and increments neural preparation signature version3→4. It deliberately does not rewrite old manifests or reinterpret their provenance. A legacy neural bundle with the old signature will not establish compliance for a new preparation. eSpeak fixtures and the live paid adapters' contracts remain available; no live quality claim is made.
