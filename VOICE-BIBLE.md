# Firefly Garden — Voice Bible

R4A preparation, 11 December 2026. **All final casting is awaiting human approval.** Existing recordings are references, not approved production performances. No new paid audio was generated. The approved R3 visual identity and child-facing experience are retained.

## Casting and character identity

| Role | Stable identity and intention | Initial OpenAI candidates | Available reference |
| --- | --- | --- | --- |
| Dog Bobo · kindness | Warm, sincere, reassuring; medium-low rounded register. Offer help with gentle enthusiasm. | `ash`, `sage` | VI ash recorded for Bobo; sage recorded for Tilo |
| Cat Nori · curiosity | Bright, nimble medium-light voice. Questions arise from noticing clues; lively and controlled. | `shimmer`, `coral` | VI shimmer for Nori; coral for Mimi |
| Rabbit Mimi · courage | Soft, clear and confidently gentle. A supported breath before trying; neither aggressive nor excessively timid. | `coral`, `shimmer` | VI coral for Mimi; shimmer for Nori |
| Duck Lulu · creativity | Cheerful, imaginative medium register, rounded vowels. Comedy comes from a small well-placed pause. | `verse`, `coral` | VI verse for Lulu; coral for Mimi |
| Turtle Tilo · perseverance | Calm, patient, slightly deeper; measured steps and useful pauses, always alert. | `sage`, `ash` | VI sage for Tilo; ash for Bobo |
| Squirrel Pip · resourcefulness | Lively medium register, precise action words. Agile thought, never rushed speech. | `cedar`, `verse` | No standalone cedar take; VI verse is Lulu's reference |
| Toy Narrator | Warm, clear, emotionally engaged audiobook storyteller. Comforting presence, space for the child to understand. | `marin`, `sage` | Saved VI marin guidance; sage is Tilo's different-script reference |

These choices are hypotheses from the existing cast and documented voice availability, **not claims about how an unheard candidate sounds**. The second voice can reuse another role's recording to compare timbre; its original delivery remains disclosed. Production casting should resolve collisions rather than make several characters sound identical. A third proposal for every role is an original ElevenLabs Voice Design using the identity paragraph; `voice_id` remains null until an approved design session. No actor imitation, recognizable franchise performance, voice cloning, animal noises, extreme pitch conversion, added laughter or extra words.

## Reusable emotional direction

| State | Intention and delivery | Guardrail |
| --- | --- | --- |
| Greeting | Invite one child, easy onset, audible smile | No advertising excitement |
| Curiosity | Notice one detail, gentle phrase-level questioning | Preserve Vietnamese lexical tones |
| Surprise | Brief pause at a small discovery, then clear words | No unwritten gasp/shout |
| Concern | Care for a friend, reduce intensity | No frightening or breathy whisper |
| Thinking | Pause before the idea; stress the useful word | No added filler |
| Listening | Silent attentive reaction unless a response is written | Do not synthesize an empty turn or add “uh-huh” |
| Encouragement | Patient confidence, offer another try | No pressure or overpraise |
| Focused action | Steady breath, clear action phrases | No rushing |
| Happiness | Joy through rhythm and smile | No shrill squeaking |
| Calm ending | Settled cadence and space after the sentence | Stay audible and awake |

Identity stays fixed across states. Do not use a new voice ID for each emotion. Proposed English pace: roughly 105–130 words/minute, adjusted to intelligibility and scene. Vietnamese whitespace counts syllables, so do not use English word-per-minute limits mechanically. Evaluate phrase grouping, lexical tones and time to understand an instruction. These are directing targets, not measured success criteria.

## Scripts and actual context

`config/voice-benchmark.json` contains comparable short VI/EN scripts with identification, a question, an idea and a reassuring/action beat. These are newly authored audition copy, **not replacements for story prose**. The Studio shows the current script, pronunciation-expanded TTS input and unchanged source dialogue separately. New scripts and all ten emotion takes are unrecorded.

Use source speaker IDs, not a guessed character from the page image. Bobo's `p2s1` (“I am here to help!” / “Có mình giúp đây!” in the source JSON) is encouragement; Pip's `p6s1` (“A little knot helps a lot!” / “Thắt nút nhỏ, giúp việc to!”) is focused confidence. Page 4 narrator observes the unreachable ribbon, then describes Pip thinking; use concern → thinking without changing narrator identity. Page 6 narrator describes securing the loop; focused action → relief. Page 8 is a calm happy ending. Exact source strings are in the catalog; they take precedence over this description.

Names and area names use `config/world.json` aliases through `pronunciation.prepare`. Keep `page.text` unchanged. Review Bobo, Pip, Mimi, Nori, Lulu, Tilo, Đom Đóm and localized area names in complete phrases, not isolated dictionary tokens. A speaker's question contour must not erase Vietnamese word tones. Accent-insensitive alignment exists only to map measured time to display words; it cannot validate pronunciation or lexical tone.

## Listening protocol and rubric

Use the same device, volume and script for each A/B round. Compare original reference files first; they are not loudness normalized, and peak/RMS are not LUFS. Later authorized takes should have the same model, sample format and mastering settings. Record role/language/emotion/candidate, exact file hash, device, reviewer and time. Counterbalance A/B order manually. Listen at least twice; repeat a short phrase without reading to test intelligibility. A Vietnamese-fluent adult must judge tones and aliases; a fluent English reviewer judges English. Child testing requires a later appropriate supervised study, not inferred acceptance from adult preference.

| Dimension | What the listener checks | Score |
| --- | --- | --- |
| Naturalness / pronunciation | Fluent syllables, consonants, no odd joins or dropped/added words | blank |
| Emotion | Intention is clear without overacting | blank |
| Character personality | Distinct and aligned with the role | blank |
| Child-friendly pace | Instructions understandable with useful pauses | blank |
| Vietnamese tones / names | Correct lexical tones, stable names and area aliases | blank / N/A for EN-only pass |
| Consistency | Same identity across phrases, emotions and pages | blank |
| Audio artifacts | No clipping, noise, pumping, warble or abrupt edits | blank |
| Cross-language suitability | Same character remains recognizable in VI/EN | blank until matched takes exist |

Suggested scale: 1 unusable, 2 needs major correction, 3 usable with revisions, 4 strong, 5 approve for this criterion. Do not prefill or average missing criteria. Wrong meaning, harmful performance, name/tonal errors or intelligibility failures block selection regardless of average. Studio saves preferences and free-text observations locally; it does not manufacture these scores or approve production.

## Rubric and immersive modes

Rubric mode: fixed toy voice for narrator **and main-character dialogue** per language; supporting dialogue has a different fixed voice. Existing OpenAI defaults are marin/cedar in EN, VI, FR and ES. Azure defaults are Jenny/Guy, HoaiMy/NamMinh, Denise/Henri and Elvira/Alvaro. Immersive/companion mode may use an approved main-character performance and eventually one voice per speaker, with separate manifests and explicit parent selection.

R4A fixes the live and neural-preparation routing that previously cast main dialogue natively inside the nominal fixed mode. It does not rewrite old recordings. Neural preparation signature version 4 prevents reuse of version-3 performances as newly compliant fixed narration. Existing files/checkpoints are retained; legacy neural bundles require later authorized preparation to obtain a matching new signature. The eSpeak offline demo remains unchanged.

## Approval boundary

Review the actual samples at `/voice-studio.html`, then approve candidate IDs, language pair, scope, maximum dollars and permitted retries before a paid batch. Recommended first batch: Bobo/Pip × two candidates × VI/EN, eight short takes. The initial budget proposal and full-story scenarios are in [docs/r4a/COSTS.md](docs/r4a/COSTS.md). R4A stops here; R4B animation and R4C production audio require separate authorization.
