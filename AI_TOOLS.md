# AI tools declaration

- Anthropic Claude (claude.ai): review of the repository against the brief, and on 2026-12-12 implementation help for the pipeline hardening (preflight before paid calls, bonus-failure handling, slogan/route rules, translation few-shot examples, TTS transcript/silence/duration checks, YOLO detection rules, the `firefly character` pair command, `scripts/rebuild_library.py` and the README quickstart). The candidate reviews and must be able to explain this code.
- OpenAI ChatGPT / Codex: requirements analysis, implementation assistance, debugging, tests, copy and documentation. Repository commits identify AI-assisted work. The candidate must review and be able to explain the code.
- Built-in OpenAI image generation: original static product artwork (not evidence of the runtime image API). Prompts and asset provenance are retained in `docs/ART.md`.
- Configured OpenAI Responses API: live species/color analysis, outline, story, review, repair, translation and back-translation. Exact model and usage retained per run.
- Configured Image API: live photo-reference portraits, contextual four-frame pose sheets, supporting-character portraits and two-reference page illustrations; prompts, parameters, failed attempts and visual reviews retained.
- Configured Realtime API (OpenAI), Azure Speech adapter, or optional Gemini 3.8 TTS adapter (`@google/genai`): live narration from supplied text behind explicit user confirmation and budget caps. Never clones a real person's voice.
- Optional local faster-whisper: measured word timing/alignment and speech text mismatch detection (upstream Python pipeline).
- Deterministic demo fixtures: authored multilingual story and static art, explicitly marked `demo`; not an LLM result and not a recognition benchmark.
- Node.js / Express / React UI polish (AI Studio Build): compatibility audit, localized UI, interactive 2.5D storybook staging, Web Audio procedural ambience, and AI Engineering Inspector consuming existing manifests and artifacts without fabricating scores or spending API credits.

The photo-to-book rebuild also used Codex for the Node-to-Python bridge, reference-photo identity, personalized naming, standalone entry, reader artifact isolation, bounded page repairs and automated checks. Entry presentation artwork was generated with the built-in image tool; its provenance is in `frontend/public/art/entry/provenance.json`. The authorized one-photo live pilot uses the locally configured provider key and preserves usage/checkpoints separately from fixture tests.

Do not claim an unexecuted API call or unmeasured model accuracy. Current restoration evidence is in `docs/FLOW-REBUILD.md`; `docs/STATUS.md`, `docs/COMPATIBILITY-AUDIT.md`, and `docs/REQUIREMENTS-TRACEABILITY.md` retain dated earlier records.

The 2026-12-12 2.5D extension used Codex for topic/scene contracts, photo-identity prompts, bounded sprite/scene checks, shared portrait reuse, recovery tests and budget pause controls. `docs/evidence/2_5d-20261212/README.md` distinguishes actual API outputs, authored UX tests and the second story's human-guided editorial repair. After the user reported $0.06 credit, paid verification stopped; subsequent checks were local only.
