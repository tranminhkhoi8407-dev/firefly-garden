# Results and reproducibility

Latest verification: **2026-12-13, Asia/Bangkok**. Environment: Windows x64, Python 3.12, Node/Vite with committed lockfiles. Paid calls went through the OpenAI-compatible gateway ShopAIKey (`OPENAI_BASE_URL=https://api.shopaikey.com/v1`, `FIREFLY_MODELS=config/models/shopaikey.json`). Paid calls are paused again (`python -m firefly paid off`).

## What has actually run

| Check | Observed result | Evidence |
|---|---|---|
| Python suite | **131 passed** (fake providers only, no network) | `python -m pytest -q` |
| Python static checks | Passed | `ruff check .` |
| TypeScript + production build | Passed | `npm run lint`, `npm run build` |
| Node tests | **6 passed** | `npm test` |
| Packaged samples | The three sample books meet every story rule in all four languages (EN 26–40 words/page); 468 clips decoded, all with word timings | `python scripts/verify_samples.py` → [sample-check.json](sample-check.json) |
| Key check (free) | Key accepted; all configured models listed by the gateway | `python -m firefly doctor --check-key` |

## Part A: scan (live, 10 labeled photos)

| Metric | Result |
|---|---|
| Supported-species accuracy | **8/8** |
| Color accuracy on known species | **8/8** |
| Joint species/color accuracy | **8/8** |
| Unknown rejection (two horse photos) | **2/2** |
| API errors | **0** |

Run on 2026-12-12 with the `config/web.json` scan (local YOLO detector, then a gateway `gpt-5.1` review of identity and color against the photo): [metrics](evidence/scan/metrics-2026-12-12-yolo.json). The earlier vision-API run from 2026-12-11 also scored 8/8, 8/8, 2/2 ([metrics](evidence/scan/metrics.json)). Ten photos is a small set; the 0.75 confidence threshold has not been calibrated on a separate set.

## Three complete books (Parts A, C, D, E)

The three books in `samples/live` were made again on 2026-12-13 with the current rules: a matte-clay 3D portrait of the photo animal (the dog reuses the approved style-test portrait, `docs/evidence/style-test/`) and, as second character, a garden friend that already has 3D art and is of another species. `python -m firefly run data/photos/rabbit-white.jpg data/photos/cat-orange.jpg data/photos/dog-brown.jpg` (default profile `config/submission-lite.json` + gateway overlay) completed the rabbit; the cat (Vietnamese translation repair limit, then free Edge voice refusals) and the dog (Edge refusals) were finished by resuming from checkpoints, the last runs with paid requests locked. The [batch summary](../samples/live/batch-summary.json) lists the final state of each. The 2026-12-12 versions are in Git history.

| Book | Second character | English words/page | Audio | Words with measured timing | Flags left for a human |
|---|---|---|---|---|---|
| [Rabbit / white](../samples/live/rabbit-white-7183966ba3-live/result.json) | Turtle Tilo | 26–38 | 32 clips, 511.9 s | 1164/1164 | portrait kept although its check flagged a grey (photo: pink) nose and a plush rather than clay finish; French review findings after the repair limit |
| [Cat / orange](../samples/live/cat-orange-9faf561ee4-live/result.json) | Rabbit Mimi | 28–40 | 32 clips, 614.4 s | 1247/1247 | French review findings after the repair limit |
| [Dog / brown](../samples/live/dog-brown-746a342ce5-live/result.json) | Duck Lulu | 30–38 | 32 clips, 551.9 s | 1246/1246 | none |

Each book has a real scan, a 3D portrait with a four-pose sprite sheet, an eight-page English story (beginning, problem, solution, happy ending; areas and skills from the world bible), FR/ES/VI translations with review and back-translation, and narration in all four languages. Word counts follow the validator's count (40 is the cap). On the stage both friends stand in the area's painting: the portrait is cut out locally (`firefly/cutout.py`, no API) and framed like the friends' 3D art; a cut-out that is not one clean shape keeps the cream card. The first version classified pixels by colour (GrabCut seeded from the cream border); on a cream Labrador from a live web test (2026-12-13) it bit into the top of the head and punched holes in the paws. It now finds the figure by its outline (the background is what the border reaches without crossing a Canny edge), so fur the colour of the paper stays; the floor shadow is removed only where it is paper-coloured, low, connected to the outside and not behind a firm edge, and paper closed off between legs only as one solid smooth patch. Checked by eye on five portraits (white rabbit, orange cat, brown dog, black cat, cream Labrador): no holes; a thin pale rim can remain under a tail or paw. `tests/test_cutout.py` covers the cream-on-cream case.

**Story poses in the reader.** Each pose sheet was drawn by the image API from the book's 3D character and four story moments (pages 1, 3, 5 and 8) and passed a vision check. Its panels are now cut out locally (`firefly/poses.py`, no paid call) and the reader shows the pose on its page; a panel that is not one clean figure is skipped and that page keeps the portrait (`pose-frames.json`). Used: cat pages 1, 3, 5, 8; dog pages 3, 5; rabbit pages 1, 3, 5, 8. For a pale animal on cream paper the portrait's floor-shadow rule also removed a far leg in shade (holes in a cream Labrador's legs); pose frames keep shaded parts that still have fur texture and are tall like a leg, while the smooth, flat floor shadow is still removed. The checker passed the dog sheet although a small duck appears in panels 1 and 4; the cut-out rejects exactly those two panels.

**Voice.** The gateway's speech routes answered 429/504 for this key, so narration uses free Microsoft Edge neural voices (`edge-tts`): one fixed toy voice per language (`en-US-AnaNeural`, `vi-VN-HoaiMyNeural`, `fr-FR-EloiseNeural`, `es-ES-XimenaNeural`) and a second voice only for the supporting character's lines (character-voice bonus). Word timings are the engine's own word-boundary events, mapped onto the displayed words; **3657/3657** lexical words across the 96 clips have a start and end. Edge is a free online service, not an OpenAI TTS model. On 2026-12-13 it refused about half of the requests for a while, the same sentence succeeding and failing on retries (not tied to the text); the Edge client now waits 3, 10, 30, 60 and 90 s (`edge_retry_seconds`) instead of failing a book after about 15 s.

**Fixes made during the run** (each has a test): the gateway's bursts of HTTP 500 errors get a longer, capped back-off; a translation repair that copied the English source is rejected; a repeated slogan line is removed from the English story; French spaced punctuation no longer lowers timing coverage; reviews run on `gpt-5.1`, because the cheaper checker flagged correct Vietnamese pronouns; the portrait prompt turns a back-view photo toward the viewer and draws exactly one animal (the first cat portrait had no face and its sprite sheet had an invented second kitten).

## One full run (log)

On 2026-12-13 the one command ran once from scratch for the three photos into a fresh folder (no resume): [run.log, batch summary and every photo's events](evidence/full-run-2026-12-13/README.md). 35 minutes. **1 of 3 complete**: the dog book finished (four languages, 32 clips); the rabbit stopped at its story because page 3 still had 46 words after two repair rounds; the cat stopped at its audio because the free Edge voice service refused about half of the requests. The batch carried on after each failure and each error names the photo and the step. The three finished books in `samples/live` are the earlier books, finished by resuming.

After this run (same day) the page repair changed: the model is now told the page's word count and how many words to cut; code counts the rewrite and sends it back with its own count, up to three times; and when length is the only problem left after the last repair round, the story gets one extra shortening round and a full recheck. The 40-word rule itself is unchanged, and a page that stays too long still stops the book. Tested offline with fake providers only; not yet measured on live runs.

## Inputs (world bible)

`config/world.json` holds the brief's inputs: 5 species and 5 colors, one main character per species with name, slogan and skill, the **supporting characters** (`supporting_characters`: the five garden friends; a story pairs the photo animal with one friend of another species, chosen for the topic), **one location with five areas**, names in EN/FR/ES/VI, punctuation notes (`locale_rules`), banned words per language and a respelling of every character and area name for speech. Until 2026-12-13 the file also listed Pip, Uma and Teo as supporting characters and two extra areas; those belong only to the authored demo books now (role `demo_supporting`, `config/demo-areas.json`). The three live books already used the five friends as supporting characters (Tilo, Mimi, Lulu) and only the five areas.

## Part B: chosen species/color pairs

`python -m firefly character duck:black turtle:white rabbit:orange cat:yellow dog:white --yes` produced five portraits, and all **5/5 passed** the identity check (made on 2026-12-12 with the earlier 2.5D picture-book style; the current portraits use the 3D clay style): [contact sheet](evidence/part-b/grid.png), [summary](evidence/part-b/summary.json), one folder per pair with prompt, metadata and check.

## Bookshelf voice, highlighting and friend chat

Every book on the bookshelf now uses the same Edge toy voices: the three live books above, the six authored demo books (earlier voiced with the eSpeak fixture, including the 30-page festival book) and the Bông and Teo 2.5D book (earlier voiced with OpenAI Realtime `marin`/`cedar`, EN/VI only; it now has all four languages). `scripts/revoice_library.py` re-voiced them without changing any story text, wrote engine-measured word timings for every page (no page has an untimed word) and records the previous provider in `revoice-provenance.json`. The free service throttled after several hundred requests; the script waits and resumes from its cache, and swaps recordings only after a whole book succeeded. Demo books remain labeled as authored, not scored AI runs.

The reader highlights the word being spoken from those timings on every animation frame (checked in the browser on the Mimi demo book: the highlighted word followed the narration word by word and was empty only in the pauses between sentences). Tapping either friend starts a two-line chat in every book: the authored demo stage as before, and in generated books both portraits on the area's scenery or round portrait buttons over a scene illustration, using the page's own dialogue lines. While a generated book is read aloud the friends also talk in turn without a tap: the speaking friend glows and its bubble shows the line being voiced, a friend with no line on that page answers (the page turn waits 2.4 s for it), and on a narration-only page the two start their own chat. Checked in the browser on the cream Labrador book (pages 2, 3, 5, 6). The bookshelf filters by animal species.

Scene illustrations (main and supporting friend acting out each page) exist for the Bông and Teo book. `scripts/add_scenes.py` can add them to the three live books without changing their stories; its dry run estimates 8–9 images per book (at most $12.48 for all three with one repair per scene). That paid run has not been made.

Since 2026-12-13, new books choose their second character among the five garden friends with 3D art (another species than the photo, picked by topic), and the portrait style asks for the same matte-clay 3D look in a single drawing. Two paid portrait tests from the brown dog photo (about $0.25 each on the ShopAIKey usage counter, `docs/evidence/style-test/`): with text-only style instructions (v3) the image stayed near-photographic, yet the gpt-4.1-mini checker passed it as 3D clay. Version v4 attaches a garden friend of another species (Nori) as a style-only reference, allows the friends' cute proportions and moves the portrait check to gpt-5.1; it produced a full-body clay figure that keeps the dog's white blaze, dark muzzle, black nose, ear shape and pink tongue. The rabbit and cat portraits of the rerun were the next two v4 images: the cat passed, the rabbit was kept with the flags above. Three images are not a measured success rate.

## Photo -> 2.5D painting -> 3D friend

Live portraits are now drawn in two steps (`painted_step` in `config/default.json`): first a photo-faithful 2.5D picture-book painting (`config/painted-direction.json`, the style the 2026-12-12 books used, `prompts/painted.md`), then the 3D clay figure from the photo, that painting and a garden friend's style reference. The waiting screen shows the photo, the painting as soon as it exists and then the 3D friend; page 1 of a book shows the same three steps. If the painting is refused, the 3D portrait is drawn from the photo alone and the book continues (`bonus_failures.painted_step`). This adds one image (about $0.25 on the ShopAIKey counter) and roughly a minute per new book. It is covered by offline tests with fake providers (`tests/test_painted.py`) and one live run on 2026-12-13 ([comparison](evidence/painted-flow/cat-black-flow.png), `docs/evidence/painted-flow/`): the black cat photo, web journey profile, stopped after the portrait. Painting 18.6 s, 3D portrait 22.6 s, gpt-5.1 check 9.3 s (portrait stage 53 s); the check passed on the first attempt and both images keep the black coat, yellow eyes and the small red collar visible in the photo. The ShopAIKey usage counter rose by $0.49 (scan inspection, two images and the check). One photo is not a measured success rate, and whether the painting makes the 3D portrait more faithful than the photo alone has not been compared.

The three books above show their 2026-12-12 2.5D portraits in that strip (`character-painted-meta.json` says so): their 3D portraits were drawn from the photo and the style reference, not from those paintings.

## Faster first book in the web journey

The web journey (`config/journey.json`: the web profile without new scene images) reads the child's own language first. After the English story it translates that language, voices it, and publishes a partial book (`result.json` status `partial`); the waiting screen then shows **Read now** while the other languages, the pose sheet and their voices are made, and the open reader picks them up every 8 s. Page narration runs three pages at a time (`audio_concurrency`), and a sentence repeated on two pages is still synthesized once. This is covered by offline tests with fake providers and checked in the browser with a staged journey (the partial book opened with Vietnamese text and voice, and French appeared in the open reader when the book completed). No live journey has been timed with it yet; a CLI book took 11–14 minutes before these changes (2026-12-12/13 runs: scan about 10 s, portrait and check about 1 min, story with reviews 1–5 min, translations 4–5 min, pose sheet about 1 min, sequential narration of 32 clips about 5 min).

## When a book stops

A stopped book now says why on the waiting screen, in the screen's language, instead of only "let's try again". The worker records a structured reason (`firefly/problems.py`: step, code, whether continuing can help, and the facts, such as "page 5 has 41 words; the limit is 40" or which portrait checks failed); `journeys.ts` passes it on (older failures get the same reason from their error text) and `frontend/src/journeyProblems.ts` words it. If the child's language was already readable, the screen also offers **Read what is ready**. Found in live web tests on 2026-12-13: one book stopped once on a 41-word page, and a duck book stopped at the pose sheet because the local spending ceiling ($17, a value suggested for that test) was reached while the conservative ledger read $16.76; continuing could not help, which the old screen did not say. The user then removed the application spending ceiling: in production a book should stop only on a content-rule violation. The ledger still records every call; the provider balance is the real limit. Covered by `tests/test_problems.py` and checked in the browser on copies of those two journeys.

## Cost

The gateway's billing endpoint reported **$19.43** used in total on this key on 2026-12-13 (hard limit $20): the full run above and more of the user's own web tests (about $4.16 together), on top of $15.27: the user's earlier live web tests (a cream Labrador book and most of a duck book, about $2.36), the two-step portrait test above ($0.49), on top of $12.41: $8.96 by the end of 2026-12-12 (every development run, the first three-photo batch, the cat rerun, Part B and the Part A scan), two style-test portraits (about $0.49) and the 3D rerun of the three books (about $2.96, including the repeated Vietnamese translation of the cat book). The local ledger is a deliberately conservative estimate and reads higher; the provider's billing is authoritative. Avoidable costs: on 2026-12-12 a change to which review steps use the checker model changed the text configuration digest, so the rabbit portrait and sprite were regenerated, and the cat portrait was regenerated after a prompt fix.

See [REQUIREMENTS.md](REQUIREMENTS.md) for the acceptance map of every part and bonus and [ARCHITECTURE.pdf](ARCHITECTURE.pdf) for the design handoff.
