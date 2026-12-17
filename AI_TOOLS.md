# AI tools declaration

- Claude: review of the repository against the brief, and on 2026-12-12 implementation help for the pipeline hardening (preflight before paid calls, bonus-failure handling, slogan/route rules, translation few-shot examples, TTS transcript/silence/duration checks).
- Claude: OpenAI-compatible gateway support (`OPENAI_BASE_URL`, `FIREFLY_MODELS` overlay, free `doctor --check-key`), hermetic tests, the ShopAIKey speech diagnosis, the free Edge neural voice adapter with engine word timing, running the live batch and updating the results documents, the two-step portrait (photo → 2.5D painting → 3D), the outline-based stage cut-out.
- Microsoft Edge neural voices via the open-source `edge-tts` package (no key): toy voice, supporting-character voice, FR/ES audio and word boundaries for the ShopAIKey profile.
- Claude: recording script, editing and narration text of the demo video (`docs/demo/`), read by the Edge voice `en-US-BrianNeural`; and the one-animal pose sheet with its colour cut-out.
- Codex: requirements analysis, implementation assistance, debugging, tests, copy and documentation. Repository commits identify AI-assisted work.
- Built-in OpenAI image generation: original static product artwork (not evidence of the runtime image API). Prompts and asset provenance are retained in `docs/ART.md`.
- Configured OpenAI Responses API: live species/color analysis, outline, story, review, repair, translation and back-translation. Exact model and usage retained per run.
- Configured Image API: live photo-reference portraits, contextual four-frame pose sheets, supporting-character portraits and two-reference page illustrations; prompts, parameters, failed attempts and visual reviews retained.
- Configured Realtime API (OpenAI), Azure Speech adapter, or optional Gemini 3.8 TTS adapter (`@google/genai`): live narration from supplied text; paid calls can be paused locally (`python -m firefly paid off`) and every call is recorded in a cost ledger. Never clones a real person's voice.
- Optional local faster-whisper: measured word timing/alignment and speech text mismatch detection (upstream Python pipeline).
- Deterministic demo fixtures: authored multilingual story and static art, explicitly marked `demo`; not an LLM result and not a recognition benchmark.
- Node.js / Express / React UI polish (AI Studio Build): compatibility audit, localized UI, interactive 2.5D storybook staging, Web Audio procedural ambience, and AI Engineering Inspector consuming existing manifests and artifacts without fabricating scores or spending API credits.

The photo-to-book rebuild also used Codex for the Node-to-Python bridge, reference-photo identity, personalized naming, standalone entry, reader artifact isolation, bounded page repairs and automated checks. Entry presentation artwork was generated with the built-in image tool; its provenance is in `frontend/public/art/entry/provenance.json`. The authorized one-photo live pilot uses the locally configured provider key and preserves usage/checkpoints separately from fixture tests.

Do not claim an unexecuted API call or unmeasured model accuracy. Current restoration evidence is in `docs/FLOW-REBUILD.md`; `docs/STATUS.md`, `docs/COMPATIBILITY-AUDIT.md`, and `docs/REQUIREMENTS-TRACEABILITY.md` retain dated earlier records.

The garden and reader refinement used Codex for the personal bookshelf, settings, listening guidance and vocabulary design and implementation. OpenAI's built-in image generation relit the existing garden bridge artwork for the night mode. The [night artwork provenance](frontend/public/art/r3/garden-night-provenance.json) records the source and delivered assets. Vocabulary playback uses saved story audio and available measured word boundaries.
