# Demo guide - under five minutes

The brief accepts a video of up to five minutes **or a page that shows the results**. This project's results page is the local web app (and each book's standalone `viewer.html`). Say clearly whether a book is a live AI run or an authored demo book (demo books are labeled).

Start the app before recording (`npm run dev`, then http://localhost:3000) so the demo does not wait on generation.

| Time | Show | Explain |
|---|---|---|
| 0:00-0:40 | Terminal: `python -m firefly run data/photos/rabbit-white.jpg data/photos/cat-orange.jpg data/photos/dog-brown.jpg` (or its saved `events.jsonl`) | One command, one folder per photo, every step and API/TTS call logged; a failing photo does not stop the others |
| 0:40-1:20 | A live book from `samples/live` in the bookshelf: page 1 shows photo → 2.5D painting → 3D friend | Part A scan result, Part B portrait and its identity check, pose sheet |
| 1:20-2:20 | Press listen: narration, highlighted words, the two friends talking in turn, auto page turn | Part E: fixed toy voice, second voice for the supporting character, measured word timings |
| 2:20-3:00 | Switch VI / EN / FR / ES on the same page | Part D: same pages, names and slogans in each language |
| 3:00-3:50 | Adult inspector: scan, prompts, review findings, repair versions, back-translation, audio manifest | Parts C and D self-correction; nothing is hidden when a review is left unresolved |
| 3:50-4:40 | Stop a run and start it again (`resume_hit` in `events.jsonl`); the architecture PDF; `docs/RESULTS.md` numbers | Part F resume and config swap; Part G report with real numbers and known gaps |

Pronunciation checklist for a live book: character and area names in every language, French spacing before ! ? : ;, Spanish ¡ ¿, Vietnamese tones; the narrator voice stays fixed and the supporting character's lines use the other voice. Every page has a non-empty clip with a sensible duration.
