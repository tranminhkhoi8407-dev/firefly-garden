# Photo-faithful 2.5D verification · 2026-12-12

These are actual provider outputs and observed checks. Authored browser fixtures are recorded separately. No earned score, hidden-set accuracy or pixel-perfect identity is claimed.

## Read the complete book without API credit

Run the website normally, open **Xem thử truyện mẫu → Tủ sách của bé**, and choose **Chó Bông và Chuột Teo khám phá tiếng gõ nhẹ**. The packaged [live book](../../../samples/live/photo-faithful-2_5d/result.json) includes eight 1536×1024 scene images, a four-frame pose GIF, four story languages and sixteen EN/VI recordings. Reading requires no new generation. The source photo is not redistributed; its hash and original ignored output location are retained in the package manifest.

![Actual page 5 on desktop](live-page-5-desktop.png)

## Part A

[Metrics](scan/metrics.json) record the shared YOLO-plus-reference-review policy on the ten existing sourced photos: known species **8/8**, main color **8/8**, joint **8/8**, unknown rejection **2/2**, API errors **0**. Both unknown examples are horses. This small set is not broad unknown coverage or an estimate of hidden accuracy.

Raw YOLO predictions, appearance observations and final machine-readable predictions are kept separately under `scan/predictions/`. Two ducks were recovered after raw YOLO returned unknown; three known colors were refined. This is not YOLO-only accuracy. `confidence` retains the raw detector value, including zero for one fallback; it is not a calibrated combined confidence. The shared species/color policy was measured before the later clarification of reference-image position labels. No training on these photos or threshold fitting was performed.

## Part B

[Five portrait cases](portrait-report.json): puppy/white, rabbit/white, cat/orange, duck/yellow and turtle/brown. All five eventually passed the model identity/style/accessory checks and visual spot checks. This is five selected pairs, not all 25 combinations. The back-view cat keeps its back view; hidden facial features are not invented or verified.

The earlier `report-v*.json` files retain failures. A more explicit sculpted style replaced the first overly photographic candidates. The rabbit checker initially confused the source photo with the generated candidate; references and the final candidate were then explicitly labeled, and the same candidate was re-audited without another image purchase. Failed images/receipts remain in the original ignored shared cache; only the final accepted portraits and review records are packaged here.

The API adapter records model, size, quality, complexity, reference order, usage and `seed_supported: false`. Main-animal prompts prohibit invented bows/collars/clothing. Secondary photo markings are preserved in appearance data rather than being overwritten by the five-color label. Identity is still an approximation and can drift under new poses or lighting.

## Part C

The complete curiosity book uses Bông and Mouse Teo only. Its English page word counts are **28, 38, 34, 35, 35, 35, 37, 35**. It visits Leaf Gate, Flower Meadow and Lantern Tree, with the tapping clue and returning the tin providing the moves' purposes. Bông locates the sound; Teo retrieves the tin through a gap. Four story phases, both own-speaker slogans, safety checks and before/after repairs are retained in the package's `quality/`.

Eight scene edits use the same main and supporting portraits as references. Each has a separate prompt, receipt and identity/action/safety check. The four sprite poses use pages 1, 3, 5 and 8; the actual GIF has four frames. These are contextual still poses, not smooth character animation or a 3D model.

[The second English story](second-story/stories/en.json) explores kindness with Bông and Hedgehog Uma. Its page word counts are **25, 33, 24, 22, 23, 24, 22, 28**. It reuses the main portrait. It intentionally stops before translations, additional images and audio. Editorial checks found missed causal problems; [the actual issues](second-story/editorial-review.json), earlier prose, API repair and subsequent checks remain available. This human-guided repair must not be represented as an automatic critic catching every problem.

The five-topic catalog and new-adventure flow are implemented. Only these two new English story examples were reviewed; all topic/species combinations have not been evaluated.

## Checks and budget

- [Artifact verification](verification.json): four language structures, eight scene checks, four actual GIF frames, sixteen nonempty recordings, package hashes and both English stories' structural rules.
- [Fixture browser report](browser-fixture-report.json): desktop/mobile onboarding, name/topic gate, recovery, additional adventure, playback and shelf. Authored content and local eSpeak establish UX behavior only.
- [Actual-book browser report](live-report.json): eight existing scenes, four text languages, real EN/VI playback/pause, desktop/mobile, no page errors and no mutation requests. Browser plugin was unavailable; checks used installed Edge through Playwright.
- Free checks: 70 Python tests, 4 Node tests, TypeScript, frontend build and Ruff. The pause regression asserts zero provider reservations before rejection; Node verifies paid TTS is blocked while prepared books still load.

The [application snapshot](budget-snapshot.json) is about **$3.00**, including earlier activity and debugging. It does not report the provider's remaining credit or invoice. The user subsequently showed **$0.06** provider balance, so **all further paid calls were stopped** and the ignored local pause flag was enabled. No paid call was used to verify that pause. Keep the existing ledger, checkpoints and audio cache.

This book does not include FR/ES recordings or measured word alignment. Its sixteen recordings contain **zero measured word timestamps**. Optional bonus implementations do not by themselves establish live quality or points.
