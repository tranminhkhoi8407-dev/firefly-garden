# Character narration

The five auditions in `frontend/public/voices.html` are actual OpenAI Realtime recordings, not eSpeak or pitch-shifted versions of one recording. Preparation uses the candidate's local key, the shared application budget and a content-addressed cache. Playback uses saved files.

| Friend | Native voice | Direction |
|---|---|---|
| Rabbit Mimi | `coral` | Bright, light, gently curious |
| Cat Nori | `shimmer` | Soft, nimble and playfully curious; no added meowing |
| Dog Bobo | `ash` | Warm, rounded and reassuring; no barking |
| Duck Lulu | `verse` | Cheerful, lightly nasal and inventive; never shrill |
| Turtle Tilo | `sage` | Mellow, thoughtful and unhurried; never slurred |

These are cartoon performances of original characters. They do not imitate a real person or claim to reproduce an animal literally speaking. Text stays verbatim; the performance instructions are never read aloud.

The fixed narrator is `sage` in Vietnamese and `marin` in English, French and Spanish, with `cedar` for supporting dialogue. The Vietnamese narrator changed from `marin` to `sage` in [config/default.json](../config/default.json) on 12 December 2026; earlier packaged books and recordings keep their original `marin` audio and manifests as evidence for those runs. Because audio caches are keyed by text, voice and settings, existing recordings stay reusable and new Vietnamese pages are generated with `sage`. The companion reader additionally uses the selected main character's native voice for narration, so choosing Nori means hearing Nori tell the adventure. Both manifests are retained: `audio-manifest.json` for the fixed narrator and `audio-manifest-character.json` for companion narration. The parent can switch between them; the child does not need to configure voices.

Native recordings carry `character-voice.json` with their method and checksums, and are preserved without applying the fallback pitch processor. The fallback processor is separately identified for providers that cannot perform a native character voice. Measured word intervals remain distinct from text transcription; unmatched words are not assigned fabricated timestamps.

Run `python scripts/prepare_voice_previews.py` to regenerate changed auditions. This is an explicit paid preparation step; it requires `.env` and uses the shared ledger. Ordinary preview playback makes no API request.

References: [OpenAI Realtime voices](https://developers.openai.com/api/docs/guides/realtime-conversations#voice-options), [voice instructions and AI voice disclosure](https://developers.openai.com/api/docs/guides/text-to-speech). Model and voice settings are configurable; billing in the provider dashboard is authoritative.
