# R2 verification record

10 December 2026. Scope: isolated art benchmark, no full application redesign. Primary review URL: http://127.0.0.1:8140/r2.html. Frontend development URL: http://127.0.0.1:5174/r2.html.

## Build and preservation

- `npm run build` in frontend: TypeScript and Vite pass, producing both `index.html` and `r2.html`.
- `.venv/Scripts/python.exe -m pytest -q`: 38 passed.
- Ruff check and formatting applied to the new preparation script.
- Impeccable detector ran once over R2Benchmark.tsx and r2.css and returned `[]`. The final visual review also checked subsequent material, contact-shadow, label and responsive corrections; no second detector run is claimed.
- The pre-edit hash baseline had 282 nonignored files. The only existing implementation file changed by R2 is `frontend/vite.config.ts`, adding the separate build entry. `docs/ART.md` receives an additive provenance link. Existing app/reader/home/styles, Python modules, prompts, configs, samples, translations, audio, caches and manifests were preserved. New files live in the R2 boundary and its preparation script.
- No dependency was installed; no Git commit or push occurred.
- Existing application smoke check on the same production build: all five friend choices remain; skip intro → Bobo prepared book → recorded audio advances → replay advances the same recording. At 390px there was no horizontal overflow, page exception, external request or mutating request. This was a narrow preservation smoke check, not a full rerun of the earlier R0/R1 scenario matrix.

## Browser checks

Browser plugin/skill was not listed. The user explicitly permitted Playwright. Used installed Python Playwright and installed Chrome in headless mode, with no browser installation. Production-build and development checks both passed. Browser routes blocked external and mutating requests; none were attempted by the preview.

| Check | Result |
| --- | --- |
| Correct URL/title, meaningful content, no framework overlay | Pass |
| Page 4/6 exact source text, segment IDs and content lang in EN/VI/FR/ES | Pass |
| Play once → pause freezes frame → replay → frame 4 held without looping | Pass |
| Reduced-motion checkbox and live OS preference change | Pass; playback stops, final still shown, manual stepping retained |
| Four paired reference views | Pass |
| Eight contextual states for both characters | Pass |
| Five layer toggles change actual rendered content | Pass |
| Five preview views at 1440×1000, 768×1024, 390×844, 320×740, 844×390 | Pass; no document horizontal overflow |
| Page 4/6 actor and prop horizontal stage bounds, portrait staging | Pass |
| Keyboard skip link and focusable semantic controls | Pass |
| Console warnings/errors, page exceptions | None observed |
| External or mutating browser requests | None observed |

Raw results and reproduction scripts are retained outside the repository at `C:/workspace/firefly-r2-current/`: `qa.json`, `qa-production.json`, `checks.py`, `checks-production.py`, `capture.py`, screenshots and `finish-review.md`.

## Visual fidelity and correction ledger

The source R2 Proposal/Review specified art direction and staging, not a pixel-exact UI screenshot. No fabricated approved screenshot, similarity score or agency certification is supplied. The generated reference and environment master were opened with `view_image` alongside actual implementation captures.

| Comparison | Finding and resolution |
| --- | --- |
| Material | Initial fuzzy/plush surface contradicted the clay brief. Generated corrected reference, pose sheets, action strip and supporting pose; current render uses smooth clay. |
| Species, color, accessories | Brown floppy-eared dog with blue heart scarf, chestnut squirrel with tail/belt retained. Historical green scarf remains in source JSON and configuration. |
| Story roles and action | Page 4 shows vine discovery/planning, page 6 shows Pip securing both objects while Bobo watches down toward the work. |
| Geography and mobile | Initial center crop lost the ribbon ledge. Replaced mobile terrain with dedicated portrait composition and independent actor positions. |
| Grounding | Separate bell initially appeared to float. Corrected baseline and added contact shadow. Shared character anchor y=480 checked. |
| Typography and palette | Existing Nunito/Lora and approved paper/deep leaf retained. Source/page metadata sits below scene heading. |
| Motion | Actual paw/loop/expression frames, one deliberate performance; no bob, scale or rotation substitute. Reduced-motion state remains complete. |
| Copy and scope | Source story unchanged; review controls and prototype disclosure are deliberate additions needed to inspect R2. Main child journey unchanged. |

Independent finish review retry returned **`disposition: ship` for presenting the benchmark for user art approval**, with no material fixes required. The first independent review was interrupted by a usage limit after preliminary findings; it did not supply a final verdict. Those findings were repaired and a fresh reviewer inspected all ten final required captures. No production approval is implied.

## Honest run notes and limits

Initial functional QA reached its keyboard check but used Control+Home after a previously focused control; that does not reset focus, so the harness expectation failed. The corrected check navigates afresh before Tab and passes. A subsequent harness file edit used the Windows default text encoding and temporarily corrupted expected Unicode literals; it was corrected to UTF-8 before the passing run. One screenshot harness used an ambiguous gallery selector and was corrected to load visible images explicitly. These were harness failures, not hidden all-green runs.

The first visual captures intentionally remain beside final captures for traceability. Functional checks are not pronunciation, translation-naturalness, recognition accuracy, live character-generation or child-comprehension evidence. No measured word timing was generated, and the authored animation cadence is not narration alignment. Production scene payload goals remain unmet by the archival PNG preview; see ART-BIBLE.md for measured file sizes and R3 work.
