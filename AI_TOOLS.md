# AI tools declaration

- OpenAI ChatGPT / Codex: requirements analysis, implementation assistance, debugging, tests, copy and documentation. Repository commits identify AI-assisted work. The candidate must review and be able to explain the code.
- Built-in OpenAI image generation: original static product artwork (not evidence of the runtime image API). Prompts and asset provenance are retained in `docs/ART.md`.
- Configured OpenAI Responses API: live species/color analysis, outline, story, review, repair, translation and back-translation. Exact model and usage retained per run.
- Configured Image API: live character and contextual sprite generation; image prompts and parameters retained.
- Configured Realtime API (or Azure Speech adapter): live narration from supplied text. Never clones a real person's voice.
- Optional local faster-whisper: measured word timing/alignment and speech text mismatch detection.
- eSpeak NG: local synthetic narration for the five authored books in `samples/demo`. The live run uses OpenAI Realtime audio.
- Deterministic demo fixtures: authored multilingual story and static art, explicitly marked `demo`; not an LLM result and not a recognition benchmark.

Do not claim an unexecuted API call or unmeasured model accuracy. The current completion and evidence state is in `docs/STATUS.md`.
