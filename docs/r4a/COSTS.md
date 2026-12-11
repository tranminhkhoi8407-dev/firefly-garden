# Audition and story cost proposal

No paid batch is authorized or executed. Values below are USD planning scenarios, not invoices. Exact machine-readable counts/formulas are regenerated in `cost-estimates.json` from actual audition scripts and Bobo story segments. Prices checked11 December2026.

OpenAI Realtime mini list rates: text input$0.60/M, text output$2.40/M, audio output$20/M. This estimate deliberately uses an **assumed**50 output-audio tokens/second plus a broad text/instruction allowance; it does not claim that every audio model emits50 tokens/second. Durations assume12–22 characters/second plus1–2sec/request and are not latency measurements. [Official model pricing](https://developers.openai.com/api/docs/models/gpt-realtime-2.1-mini).

ElevenLabs public API rates observed: v4/v3$0.08/1k characters; v4 Turbo/Flash$0.04/1k. These are synthesis text-only list estimates, excluding Voice Design previews, taxes, minimum/subscription conditions and account eligibility. Designing a voice produces preview options and consumes credits; do not treat that as free. [API rates](https://elevenlabs.io/pricing/api), [Voice Design charging](https://elevenlabs.io/docs/eleven-creative/voices/voice-design/).

Azure's official dynamic pricing page did not return a usable unit price without regional/account selection. The JSON contains a separately named **illustrative $16/M input**, not a verified quote. Obtain a real regional quote before proposing an Azure spend. No “free tier” request is assumed authorized. [Azure pricing](https://azure.microsoft.com/en-us/pricing/details/speech/).

| Proposed batch | TTS requests / output | OpenAI planning range | Conservative one-attempt reservation sum | Eleven v4/v3 text only |
| --- | --- | --- | --- | --- |
| First casting pass: Bobo/Pip ×2voices ×VI/EN |8short takes |~$0.05–0.12 |$0.80 |~$0.0664 |
| All7roles ×2voices ×VI/EN |28short takes |~$0.18–0.41 |$2.80 |~$0.2427 |
| Exact source Bobo/Pip dialogue, 2voices ×VI/EN |8short takes |~$0.02–0.06 |$0.80 |~$0.0141 |
| Full Bobo story, EN/VI, one rubric variant |20 segment requests →16 page files |See generated JSON (~$0.11–0.26) |$2.00 |~$0.1431 |
| Full Bobo story, all4languages, one rubric variant |40 segment requests →32 page files |See generated JSON (~$0.22–0.53) |$4.00 |~$0.3025 |

Per-segment requests are counted because narrator and supporting speech must be assembled into one output file per page. The reservation column is the sum of$0.10/request, **not a provider charge or an up-front batch reservation**; the existing live default is$0.04/call, whereas the proposed benchmark cap uses the neural-preparation$0.10 reserve. Reconciled sequential calls can release excess; unknown outcomes remain charged. A second permitted attempt can roughly double spend/reservations. The full cast plus source-dialogue pass is36takes and should not be silently added to an eight-take approval.

Generating both standard and immersive manifests has an upper bound near2×segment synthesis before shared-voice cache reuse. New emotions ×10states or multiple takes multiply the batch further. Alignment compute, asset preparation, subscriptions/Voice Design, tax and story/image/text-generation costs are excluded. “Full story” above means **audio only for existing source text**.

Recommendation for later approval: **eight Bobo/Pip takes, one attempt each, application batch ceiling$0.80**, no full-library regeneration. Keep the overall shared$4 ceiling and the user's reserve. Review final provider usage/dashboard; this proposal cannot observe other apps, expired credits or account billing. The existing Azure adapter lacks a monetary guard and ElevenLabs is not integrated; neither should be enabled for paid auditions until separately guarded and approved.
