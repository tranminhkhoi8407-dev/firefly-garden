# R2 — Bobo & Pip art benchmark

10 December 2026 · Completed for user art approval. The generated artwork has not yet been approved by the user. R3 and the full redesign have not begun.

Open the isolated preview at **http://127.0.0.1:8140/r2.html**. The production build includes a separate entrypoint; the existing application remains at `/`. For frontend-only development, `npm run dev -- --port 5174 --strictPort` in `frontend` serves `/r2.html` without requiring pipeline calls.

To serve the built preview later: `.venv/Scripts/python.exe -m firefly serve --port 8140 --config config/demo-espeak.json --output outputs/r2-preview`. This uses the local authored-demo configuration; it does not prepare new narration. The current review server uses a separate runtime folder under `C:/workspace/firefly-r2-current/runtime`.

## Authority and source story

Read before implementation: PRODUCT.md; docs/REQUIREMENTS.md; docs/ART.md; config/world.json; the Bobo English and Vietnamese story JSON; C:/workspace/firefly-r2-art-direction/Firefly-Garden-R2-Proposal.md and Firefly-Garden-R2-Review.html; the critique at C:/workspace/firefly-garden-critique-2026-12-10/Firefly-Garden-Critique.md; and C:/workspace/firefly-r0-r1-2026-12-10/R0-R1-Verification.md.

The authored source is `samples/demo/dog-brown-746a342ce5-demo/stories/`. `scripts/prepare_r2_sprites.py` extracts pages 4 and 6, unchanged, in all four locales into `frontend/src/r2Story.ts`, retaining source SHA-256 hashes and segment IDs. No story is rewritten by this preview.

The user's approved **blue scarf** overrides the historical green kerchief for R2 artwork only. Existing world configuration, story illustration prompts and live generation prompts remain intact. `brook_bridge` is the canonical area ID; “Stream Bridge” is the approved display wording in the benchmark.

| Page | Source truth | Artwork staging |
| --- | --- | --- |
| 4 · problem | Ribbon just out of reach; Pip finds a fallen vine; both think of a gentle plan | Thoughtful Bobo left, Pip beside the vine in the middle, coral ribbon on a mossy ledge across a visible shallow gap. Bell rests on the near bank. Its placement is an art-staging choice, not an extra narrative event. |
| 5 · context only | Bobo listens to locate the ribbon's rustle | Dedicated listening pose; not substituted into page 4 or assigned to Pip. |
| 6 · solution | Pip ties a secure vine loop around ribbon and bell | Pip performs the tightening/testing beat around both props. Bobo looks down attentively and does not tie the knot. Same bridge, bank and light, with larger actors. |

No new character, dangerous current, magic solution or early bell-ringing celebration is introduced. The reachable work position on page 6 is staging after the page-5 discovery; no invented retrieval text is added.

## Selected character bible

The selected master is [raw/reference-clay.png](raw/reference-clay.png). Initial furry variants remain in `raw/` as generation history and are not the displayed reference.

| Attribute | Bobo | Pip |
| --- | --- | --- |
| Species / coat | Brown dog; cream muzzle, chest and paws; darker hanging ears | Chestnut squirrel; cream muzzle/belly; small squirrel ears |
| Silhouette | Generous muzzle, long soft floppy ears, short limbs, broad paws, little curled tail | Compact upright body and a large curled tail with sculpted locks; tail separated from torso |
| Identifying accessory | Muted blue triangular woven scarf; centered cream heart | Natural flax woven belt with a front tie |
| Material | Smooth matte-clay volumes, tiny surface grain, sparse sculpted tufts | Same clay finish; tail volume described by solid grooved locks rather than hair fibers |
| Acting | Patient, kind, observant; thoughtful brows and focused listening | Curious, nimble, resourceful; deliberate paw work and quiet satisfaction |
| Scale | Standing reference height is the base unit | Approximately 65% of Bobo's crown height on the same ground plane |

Shared camera: restrained three-quarter view, slightly above the ground; broad warm light from upper left with soft fill. No photoreal fur, shiny plastic, aggressive teeth or human hands. Cloth remains visibly different from the clay body. Front, three-quarter, profile and rear three-quarter views are inspectable; front and three-quarter are the primary approval views.

## Poses and motion

Both characters have eight contextual states: neutral, greeting, following, surprise, thinking, listening, helping, and gentle happiness. They are **pose changes**, not a continuous walk cycle. Complete two-row pose sheets are displayed and individual poses are exported.

The separate four-frame Pip strip is a continuous **preformed-loop tightening and testing** performance: gather ends → draw snug → test loop → release and hold. Paws and expression change; the prototype does not substitute bouncing, rotation or scale changes. It is not a full physically correct knot-construction simulation.

- One whole strip was generated per action pass using the seed/reference, then corrected to the selected clay material as one strip.
- Normalized frames are 512×512; shared bottom-center anchor `(256, 480)`; one shared scale per strip. No independent frame scaling.
- Four frames play once at 400ms between drawings (1.2 seconds to final pose), then hold. This is authored playback timing, unrelated to speech timing.
- Pause freezes the current frame; replay restarts; each frame can be inspected manually. Leaving a view or hiding the document pauses performance.
- OS reduced motion or the preview checkbox stops playback and settles to the final still. Manual frame selection remains available. Nothing animates automatically on entry.

See [normalization.json](normalization.json) and [consistency-evidence.json](consistency-evidence.json). Selected Pip action raw content heights are **517–518px**. Normalized alpha bounds end at **y=480** in all four frames; height is 439–440px, with at most 1px width variation. These are image/anchor measurements, not an AI identity score or a motion-quality metric. Neutral paired crown ratio measured from displayed reference sizes is **0.65**.

## Layered environment and responsive staging

The original [environment master](raw/environment-master.png) establishes the landscape. The live DOM composition uses:

1. Opaque distant forest plate, low contrast.
2. Alpha terrain plate: middle-ground vegetation, stream, bridge and sandy bank. These stay one plate for this benchmark.
3. Separate CSS contact shadows, including the page-4 bell.
4. Transparent character sprites and separate page-4 ribbon/bell; page-6 vine/props are baked into Pip's contact-action sprite to preserve paw contact.
5. Alpha foreground plants framing the corners.

Desktop uses a 3:2 stage. Mobile uses a separately generated 4:5 terrain plate and adjusted actors/props; the right-hand ledge and shallow gap survive. The wide-screen portrait control previews that staging on desktop. Both faces, Bobo's heart scarf, Pip's tail/belt and the action props remain inside the stage. Reading text and controls remain real DOM outside the artwork. No parallax runs beside reading.

## Consistency assessment

The final visual review recognizes the same species, brown/chestnut families, faces, ears/tail, accessories, light and dimensional clay material across references, poses and scenes. It distinguishes Bobo's listening role from Pip's knot skill. The corrected material replaces the earlier plush/furry interpretation. The independent finish review returned `ship` **for presentation to the user for art approval only**; it did not approve the art on the user's behalf or certify production readiness.

Remaining limitations:

- Small eye, cheek, tail-lock and accessory-weave variations remain between independently generated reference/pose/action sheets. Anchor normalization cannot repair anatomy or prove identity by itself.
- Bobo's supporting pose has a somewhat larger scarf/heart than the neutral reference; the handoff should freeze a costume construction sheet before a production expansion.
- The loop is readable as a securing action but its exact topology is not a verified knot. Four sparse drawings are a short acting prototype, not fluid production animation.
- Fine alpha edges and color warmth need inspection against future scene palettes. Lighting has been visually compared, not measured from a 3D scene.
- Scene PNG payload is approximately **6.11 MB for desktop page 4** and **5.71 MB for page 6** (sum of referenced static visual files, excluding audio/JS/fonts). This exceeds the proposal's provisional 1.5 MB additional-scene goal. All 44 review PNGs total about 25.19 MB, including sheets and strips; the application does not preload that whole set on entry. Production compression and loading budgets remain R3 work. No low-end-phone FPS, Core Web Vitals or GPU-memory result is claimed.
- No children, physical touch device, screen reader, Safari or Firefox were tested in this task.

## Provenance and reproducibility

All new artwork used the authorized **built-in ImageGen tool**, not the project's provider adapters or API keys. No paid project API, TTS, recognition, story-generation or budget-ledger call was made. Built-in generation does not establish Part B's code-driven Image API requirement.

| Record | Contents |
| --- | --- |
| [prompts.json](prompts.json) | Initial reference prompt and tool parameter disclosure |
| [generations.json](generations.json) | Pose, scenery, prop and action prompts with reference roles |
| [refinements.json](refinements.json) | Portrait terrain and downward supporting gaze |
| [material-correction.json](material-correction.json) | Exact material correction prompts; five selected clay masters |
| `raw/*.png` | Unmodified generated outputs, including superseded variants |
| [consistency-evidence.json](consistency-evidence.json) | Raw hashes, dimensions, file sizes and measured frame bounds |
| [normalization.json](normalization.json) | Content rectangles, shared scales, anchors and delivery hashes |
| `frontend/public/art/r2/manifest.json` | Additive presentation manifest, isolated from runtime artifacts |
| `scripts/prepare_r2_sprites.py` | Reproducible cell extraction, shared-scale placement and source-text extraction |
| [DESIGN.md](DESIGN.md) and `.impeccable/design.json` | Extracted tokens and actual controls, scoped to R2 rather than adopting a global redesign |

The tool exposes prompts, reference paths and transparency selection. Model identifier, seed, quality and requested output-size controls were **not exposed**. Actual output sizes and hashes are recorded; none of those unsupported parameters is invented. The original generated files also remain in the tool's Codex generated-images folder; project references use workspace copies.

Normalization follows Game Studio's Sprite Pipeline recipe, adapted to two-row pose sheets and Lanczos resampling for non-pixel art using existing Pillow. It crops by actual alpha content and uses one global scale and shared anchor. The prop sheet did not honor an equal-cell split, so extraction uses its actual empty inter-object gap to avoid copying a ribbon fragment into the bell. No semantic character or scenery is drawn by this script. No dependencies, game engine, WebGL or Blender were added.

## Compatibility with later photo uploads

This benchmark must remain separate from generated book outputs. It is not a substitute for `character_file`, `animation_file`, story illustrations or existing quality/cost/checkpoint manifests.

For a future separately authorized runtime pilot:

1. Keep Part A's supported species and scanned dominant body color as immutable generation inputs. Do not force new dogs to this benchmark's brown, or squirrels into the main-classifier species set. Unknown remains unknown.
2. Generate a species- and color-correct canonical reference with the approved clay material and the main character's configured identifying details. Pass the photo only through the existing authorized pipeline; retain its hash/provenance.
3. Use the generated identity reference for one whole four-slot contextual sheet. Existing `create_animation` selects p1/p3/p5/p8 and checks species, color, face/accessories, exact frame count and contexts. Keep those checks and bounded failure paths; a fixed seed is insufficient evidence.
4. Parameterize style separately from species, coat color and story action. Reconcile the blue-scarf presentation override with historical green configuration explicitly before changing runtime prompts; this task changes neither.
5. Retain raw output, exact prompts/reference hashes, provider-supported parameters, checks and actual costs in each book folder. Normalize anchors after visual review without concealing failed raw consistency.
6. Use an optional presentation adapter keyed by stable page/character/area IDs. Preserve current schemas and static fallbacks. Do not replace real provider evidence with these authored assets.

The existing runtime prompts still specify historical 2D gouache and plain cream backgrounds. They will require an explicit approved migration and a real budget-limited pilot before claiming the new material works automatically for uploaded photos.

## R3 recommendation after art approval

First freeze the selected neutral identities, material, scarf/belt construction, prop scale and close-up loop contact. Then optimize delivery assets and decoded-memory/loading behavior against a representative phone and network profile.

Implement only one bounded garden → prepared friend → reader → flower → bookshelf journey. Carry forward R0/R1 readiness, abortable polling, truthful terminal states, audio recovery, pause/replay/back/exit, four-language text/audio manifests, keyboard focus, large targets and reduced motion. Separate parent and reviewer tasks from the child path. Do not expand all five friends, all areas or all eight scene sets until this limited journey has been checked.

Any paid runtime generation pilot remains a separate approval with provider, batch and cap specified. No R3 work is authorized by this handoff.
