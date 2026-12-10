# R3 — Integrated 2.5D Interactive Storybook

Completed 11 December 2026 (Asia/Bangkok). Review at **http://127.0.0.1:8140/**. R3 stops at one integrated Bobo journey; R4 has not begun. No commit or push was performed during R3 implementation. The user subsequently authorized publishing the completed work to GitHub; see the repository commit history.

## Result and implemented scope

The application opens directly into the garden with five named, semantic character targets. Pointer, keyboard focus and touch selection switch each character to a greeting pose. A brief instruction replaces the former marketing stack. The garden, reader, shelf and reward retain the approved matte-clay art, warm light, paper/leaf palette and existing Nunito/Lora type.

The verified real journey is garden → Bobo → readiness check → prepared book → recorded narration, page/language controls → completion flower → bookshelf/memory garden → reopen. Flower IDs persist after reload using the existing storage key. No wait timer or simulated AI-generation progress was added to the prepared-book path. The preparation screenshot delays a real GET response at the browser transport layer solely to capture this normally brief state.

Pages 4 and 6 now use the approved R2 layers inside the actual Reader. Page 4 shows the unreachable ribbon, fallen vine and planning; page 6 shows Pip securing the vine loop around ribbon and bell while Bobo watches. Other Bobo pages use contextual paired portraits, explicitly distinguished from full illustrations in the inspector. Other stories retain their own runtime illustration or character file. Source story text has not been changed.

`presentation.ts` provides an optional presentation registration rather than replacing the reader with a Bobo-only implementation. The authored ribbon registration requires demo provenance, dog/brown input, Bobo/Pip IDs, eight pages, and exact source page-4/page-6 area/segment/speaker/text. Different scanned colors, live outputs and unrelated books use their own files. Shelf covers independently preserve pipeline `book.image` for live, unmatched or missing identity metadata; only matching known sample mode/species/color uses the prepared clay cover.

The four-frame Pip performance is a short gather/snug/test/release beat, triggered by deliberate replay or the page's narration-start event. Audio pause, overlays, document hiding and reduced motion stop it; reduced motion holds the complete final still. Contextual portraits and greeting changes are discrete poses. There is no continuous CSS bouncing, scaling, floating or rotation and no lip-sync claim. A restrained opacity transition marks scene changes; no parallax competes with reading.

Family settings and technical review have named tabs. Upload, default language, guidance sound and character-voice preference remain available. Technical settings, provenance, quality/back-translation reports, manifests, logs, standalone viewer and ZIP download remain accessible. The optional backend admin token and existing access checks are preserved.

## Source and changes

Read before implementation: actual React/TypeScript source; PRODUCT.md; requirements map and canonical world/story JSON; the critique; R0/R1 verification; R2 Proposal and Review; R2 Art Bible/Verification; approved reference, scene and pose assets. The user's R2 approval is the visual authority. There was no new-world workshop or invented approved UI screenshot.

| File or boundary | Change |
| --- | --- |
| `frontend/src/Home.tsx` | Immediate garden, five environmental character buttons and identity-aware shelf covers |
| `frontend/src/Reader.tsx` | Consume optional scene adapter; preserve audio/error/replay/page/locale/highlight logic; readable source DOM text |
| `frontend/src/StoryScene.tsx` | Reusable layers, responsive images, contextual portraits, short frame performance, reduced-motion and asset-error fallback |
| `frontend/src/presentation.ts` | Guarded authored presentation registration and presentation asset helpers |
| `frontend/src/App.tsx` | Clear family/technical entry, honest readiness display, coherent reward and shelf, art provenance disclosure |
| `frontend/src/types.ts` | Optional already-existing library `species`/`color` metadata for safe cover selection; no API schema change |
| `frontend/src/main.tsx`, `r3.css` | Scoped application presentation and responsive overrides, preserving earlier reliability styles |
| `scripts/prepare_r3_assets.py` | Shared-scale selection poses and optimized WebP delivery from retained masters |
| `scripts/check_ui.py` | Existing playback/locale/reward smoke check updated for direct garden entry, with integrated p4/p6 and frame/reduced-motion regression checks |
| `frontend/public/art/r3/` | Delivery WebP variants, manifest and origin sidecars |
| `docs/r3/`, root `DESIGN.md`, `.impeccable/design.json`, PRODUCT/ART/README updates | Direction, provenance, actual measurements, adopted design system and handoff |

The repository was already dirty. A 360-file pre-R3 SHA baseline is retained outside Git. At the implementation boundary, only App/Home/Reader/main were changed; the optional library typing and documentation updates are additional deliberate changes. No existing file was deleted. Backend modules, provider/budget/security configuration, pipeline prompts, sample stories/translations/audio/manifests, caches, R0/R1 tests and all R2 masters remain byte-identical to that baseline. See the final preservation record for the exact changed list.

## Assets and provenance

Approved R2 Bobo/Pip and scenery were reused without regenerating their identities. One additional built-in ImageGen sheet supplies only neutral/greeting selection poses for the existing Mimi, Nori, Lulu and Tilo. It does not create their complete story or animation sets.

- [Exact new cast prompt](cast-prompt.txt), [raw sheet](raw/garden-friends.png), [provenance](asset-provenance.json).
- [Optimization parameters, sizes and hashes](asset-optimization.json); delivery manifest at `/art/r3/manifest.json`.
- Master PNGs and unmodified raw ImageGen outputs remain in the project. Output model/seed/quality controls were not exposed by built-in ImageGen; none is invented.
- Existing Pillow generated WebP copies at quality 92 with full-quality alpha. Sprites have 320/512 variants; scenery uses 768/1280 landscape and 480/768 portrait variants. Selection poses use one scale per identity and a shared `(256,480)` ground anchor across the two drawings.
- Responsive `srcset`/`picture` selects useful widths. Shelf images are lazy. Only the active page-6 action preloads its four frames, at the useful display resolution.
- Impeccable's format fallback writes origin metadata as adjacent `.webp.json` sidecars for all 70 delivery images. The scan's initial missing records were resolved; no master pixel data was altered to add metadata. Exact generation prompts remain in the linked R2/R3 records.

All new art is **development-time presentation art**. It is not a code-driven runtime Image API run, recognition result, measured AI consistency score or earned bonus. No paid project provider API was called, no TTS was generated and no API credits were spent by the application. Built-in ImageGen was the authorized image tool. No dependency or game engine was installed.

## Asset measurements

Same-layer file comparison, excluding JS/fonts/audio/HTTP headers:

| Approved scene | R2 PNG files | R3 WebP files |
| --- | ---: | ---: |
| Page 4 | 6,107,917 bytes | 753,008 bytes |
| Page 6 held scene | 5,714,968 bytes | 657,910 bytes |
| Page 6 with all four action frames | — | 808,884 bytes |

The WebP set includes useful-size downsampling as well as compression; raw masters remain available. Visual comparisons used actual browser captures and the approved masters, not a fabricated quality score.

Actual browser resource measurements at device scale factor 1, new contexts, localhost, no network throttling:

| Viewport | Before: cold garden image bodies | R3: cold garden image bodies | R3 active p4 image bodies | R3 active p6 held image bodies |
| --- | ---: | ---: | ---: | ---: |
| 1440×1000 | 2,119,538 | 688,804 | 699,818 | 619,634 |
| 768×1024 | 2,119,538 | 366,894 | 377,908 | 297,724 |
| 390×844 | 2,119,538 | 328,496 | 339,510 | 259,326 |

Values are `encodedBodySize` for image resources, not whole-application transfer totals. Active-scene totals include shared cached image bodies, whereas the garden comparison uses fresh contexts. The previous garden and the new garden intentionally have different composition/content; this is a local resource comparison, not a causal field-performance benchmark. No LCP/INP/CLS, low-end-phone FPS, decoded GPU memory or child-device result is claimed.

## Verification

Used installed Chrome through existing Python Playwright because the Browser plugin/skill was unavailable. No browser installation was required. All tests ran against the production application at localhost8140. External browser requests and unhandled mutating requests were blocked. Controlled jobs and invalid uploads were fulfilled in the browser, never sent to the live pipeline.

| Check | Actual result |
| --- | --- |
| TypeScript + Vite production build | Pass |
| Existing Python suite | 38 passed |
| Existing `scripts/check_ui.py --url http://127.0.0.1:8140` | Pass, including preserved audio/locale/reward coverage plus integrated scenes/frame pause/reduced motion |
| Ruff on new preparation script | Pass |
| Impeccable detector, once on changed UI | `[]`; final review also assessed subsequent bounded fixes |
| Functional browser matrix | 12 grouped checks passed |
| Source data | All 8 pages × 4 locales, exact prose/segment IDs and `lang` |
| Playback | Prepared audio advances; pause/replay; one active source; overlays/locale changes stop obsolete playback |
| Word highlighting | Active words verified against existing `espeak_measured_word_events`; no timing generated |
| Auto-turn/completion | Pass in bounded seek tests and in a separate natural eight-page Vietnamese playback, without seeking or TTS regeneration |
| Memory/shelf | Flower persists across reload; correct book reopens |
| Responsive | 1440×1000, 768×1024, 390×844, 320×740, 844×390; no document horizontal overflow; target bounds checked |
| Scene layout | Portrait terrain/actor staging; both faces and essential props in frame; text follows artwork on narrow layouts |
| Motion | Actual four-frame sequence; pause freezes it; final hold; OS reduced motion stops performance |
| R0 P1.1 | Mimi/Nori/Bobo open ready books with zero generation POSTs; Lulu/Tilo offer honest ready alternatives |
| R0 P1.2 | Block MP3, restore it, Replay same URL: media recovers without whole-page reload or TTS |
| Controlled job lifecycle | Duplicate submission blocked; hidden completion does not navigate; failed polling pauses; retry performs no new POST; terminal copy is truthful |
| Parent/technical | Tabs, upload focus, summary/Tab trap/Escape/focus restoration; artifact links returned HTTP 200 |
| Additional accessibility/recovery | Five groups pass: skip/focus/trap, sound persistence, controlled upload rejection/reselect, initial API outage recovery, targeted reader contrast |
| Targeted text samples | 25 samples across five viewports; minimum 14px, contrast 5.991:1 on the paper background |
| Shelf regression | Live black input, unmatched character ID and missing optional metadata all preserve supplied `book.image` |
| JavaScript/network | No page exception, external request or actual unhandled mutation. Two expected console network errors came from controlled blocked requests |

This is targeted verification, not whole-site accessibility certification. Real pronunciation/voice acting, native touch hardware, screen readers, Safari/Firefox, paid live AI and hidden-set recognition accuracy were not tested.

## Review and honest run history

The first visual batch exposed an inherited fixed 283px mobile picture height, causing text to overlap the larger scene. It was reset to automatic height. Foreground plants initially covered two name labels; actor/name layers now stay above those plants. Source/page labels were placed below headings and footer/control text was kept legible.

The independent review returned `fix` for two issues: static shelf sprites overriding live/different identities, and inherited hard button shadows. Both were corrected in one bounded batch. A browser regression tests the cover boundary. The reviewer re-read the same-path captures and returned **`ship` for the two scored fixes, with no fix regressions found**. This verdict is not a production/AI-quality certification.

Initial harness assertions expected inspector close to focus the reader's inspector button even when it was opened through the parent area; actual correct restoration is the parent entry, and the assertion was corrected. Another accessibility harness used an unscoped technical-tab locator that also matched the footer, and reset sound on every reload; both harness conditions were corrected. A Windows console encoding error interrupted the first harness's failure logging; logs were switched to UTF-8. Initial failures and final results remain separate. No failed run was rewritten as an all-green result.

Impeccable metadata embedding invoked through a Python child batch could not resolve paths; the native PowerShell launcher with absolute paths succeeded for all 70 sidecars. The initial failed scan and resolution are documented rather than claiming binary-embedded WebP metadata.

## Fidelity to R2

Approved R2 source masters and the current browser captures were opened with `view_image`. Comparison covered species/color/accessories, material, upper-left lighting, page-4 geography, page-6 skill ownership, portrait-safe action, palette, typography, readable DOM prose and meaningful motion. No pixel-exact application UI comp was supplied; no image-similarity score or invented comp approval is reported.

Intentional adaptations: garden-first composition; a limited neutral/greeting sheet for the four other existing choices; live reader controls and actual source text around the approved art; dedicated portrait scenery; named family/technical tabs; honest portraits for pages without full scene art. The application was checked against the approved art direction and staging at this scope.

## Gameloft compatibility

| Part | R3 preservation / evidence limit |
| --- | --- |
| A | Recognition, colors, unknown gate and evaluation untouched. UI artwork is not accuracy evidence. |
| B and animation bonuses | Runtime image adapters/reference/context checks remain intact; original outputs/downloads retained. Prepared clay art and manual playback do not earn automated-generation/consistency points. |
| C | Actual eight-page story, two characters, skills, slogans, moves, review/repair and illustration prompts unchanged. |
| D | Four locale sources, IDs, names, pronunciation-visible text and review/back-translation artifacts preserved; no new translation-quality claim. |
| E | Page recordings/manifests, voice selection/contracts, pronunciation, real timing and caches preserved; no new speech generation or invented word timings. |
| F | Same backend, one-command CLI/API, batch isolation, retry/resume/checkpoints/logging/security/budget. Controlled browser jobs are UI evidence only. |
| G | Viewer, inspector, original artifacts, ZIP and AI declaration remain available. This report adds R3 evidence; no new real-scan metric/full-live-run claim. |

## Remaining limitations and recommended R4

Only pages 4/6 have full approved story scenes. The other six use contextual portraits; there is no new Flower Meadow illustration set. The garden uses the approved bridge clearing as its shared environment, rather than expanding all five world areas. Four new friends have selection poses only. Fine costume/cheek/tail differences in approved R2 assets remain. There are no blink/viseme clips, accurate lip synchronization or full knot-construction animation.

The mobile player stays fixed at the viewport bottom with document clearance; full-page screenshots show it at that original viewport position over the long scroll capture. Reading remains scrollable and controls remain reachable. The prepared bundle's synthetic eSpeak narration is preserved; natural full-book playback confirms progression, not pronunciation/acting or new neural-voice quality.

After user approval of R3, R4 should first lock costume/prop proportions and a shot plan for the remaining six Bobo pages, then produce and review those scenes with the same IDs, safe regions and cooperative actions. Extend one additional character/story at a time. Migrate live style prompts only in an explicit compatible change that keeps scanned species/color, references, identity checks, retry/budget/cache contracts and historical provenance. A paid pilot still requires separate provider/batch/cap approval. Physical-device/screen-reader and low-end-network checks should precede a production claim. None of this R4 work has begun.

## Evidence locations

Raw scripts, logs, browser JSON, before/after screenshots, preservation hashes and independent review/verdict are retained at `C:/workspace/firefly-r3-current/`. Representative captures include garden/selection/preparation, reader p4/p6, playback, completion, shelf, family/technical area, desktop/tablet/mobile/narrow/landscape, plus controlled audio failure/recovery.

Before and after garden:

![Before garden](C:/workspace/firefly-r3-current/before-garden-1440.png)
![R3 garden](C:/workspace/firefly-r3-current/garden-1440.png)

Before and after page 4:

![Before page 4](C:/workspace/firefly-r3-current/before-reader-p4-1440.png)
![R3 page 4](C:/workspace/firefly-r3-current/reader-p4-1440.png)

Solution and portrait composition:

![R3 page 6](C:/workspace/firefly-r3-current/reader-p6-1440.png)
![R3 mobile garden](C:/workspace/firefly-r3-current/garden-390.png)
