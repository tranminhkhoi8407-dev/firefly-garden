# R4A handoff

Open **http://127.0.0.1:8140/voice-studio.html** while the local server is running. This separate development entry is not linked into the child-facing garden and does not replace `/voices.html`.

- [Voice Bible](../../VOICE-BIBLE.md):7identities,10delivery profiles, scripts, pronunciation, listening rubric.
- [System audit](SYSTEM-AUDIT.md), [official provider research](PROVIDERS.md), [audition matrix](AUDITION-MATRIX.md), [cost proposal](COSTS.md).
- [Configurable profiles](../../config/voice-benchmark.json), [42-row matrix](audition-matrix.json), [reproducible costs](cost-estimates.json).
- [Proposed performance contract](ANIMATION-CONTRACT.md), schema/example and [R4B/R4C priorities](ROADMAP.md).

Prepare the catalog without network or credentials:

```powershell
python scripts/prepare_voice_benchmark.py
python scripts/prepare_voice_benchmark.py --check
cd frontend
npm run build
```

Serve with the existing backend and `config/demo-espeak.json` for the preserved offline story demo, or `npm run dev -- --port 5175` for the standalone Studio. Do not run `prepare_voice_previews.py`, neural preparation or live generation just to preview this tool; those are paid paths without R4A approval.

Preparation does not instantiate a TTS client, load `.env`, read credentials, contact providers or change source recordings. Existing ffmpeg handles decoding. Candidate/notes use a versioned Studio-only localStorage key; JSON export does not contact a server. Preferences keep `production_approval=false`.

No perceptual scores, native-speaker approval, new-provider latency measurements, child-study results, visemes or lip synchronization are claimed. No commit/push or R4B/R4C execution is performed. QA evidence is outside Git at `C:/workspace/firefly-r4a-current/`.
