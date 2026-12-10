---
name: "Firefly Garden — R2 art benchmark"
description: "Scoped record of the shipped R2 prototype, awaiting user asset approval; no global design adoption."
colors:
  leaf: "#315746"
  paper: "#faf8f2"
  ink: "#263f32"
  muted: "#526451"
  line: "#d3dacd"
  wash: "#e9ecdf"
  focus: "#9d513f"
  sheet: "#eee9de"
typography:
  display:
    fontFamily: "Lora, serif"
    fontSize: "clamp(30px, 3.5vw, 48px)"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Lora, serif"
    fontSize: "29px"
    fontWeight: 500
    lineHeight: 1.25
  title:
    fontFamily: "Lora, serif"
    fontSize: "23px"
    fontWeight: 500
  body:
    fontFamily: "Nunito, sans-serif"
    fontSize: "16px"
    lineHeight: 1.65
  story:
    fontFamily: "Nunito, sans-serif"
    fontSize: "21px"
    lineHeight: 1.65
  control:
    fontFamily: "Nunito, sans-serif"
    fontSize: "16px"
    fontWeight: 700
  note:
    fontFamily: "Nunito, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  select: "6px"
  navigation: "7px"
  control: "8px"
  artwork: "12px"
spacing:
  compact: "8px"
  related: "12px"
  standard: "16px"
  section: "24px"
  open: "40px"
components:
  button-neutral:
    backgroundColor: "transparent"
    textColor: "{colors.leaf}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "10px 17px"
  button-neutral-hover:
    backgroundColor: "{colors.wash}"
  button-selected:
    backgroundColor: "{colors.leaf}"
    textColor: "{colors.paper}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "10px 17px"
  navigation:
    textColor: "{colors.leaf}"
    typography: "{typography.control}"
    rounded: "{rounded.navigation}"
    padding: "10px 18px"
  select:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.leaf}"
    rounded: "{rounded.select}"
    padding: "6px 12px"
  checkbox:
    size: "20px"
---

# Design System: Firefly Garden — R2 art benchmark

## Overview

**Creative North Star: "A small living story stage"**

This is a scan-mode record of the isolated R2 art benchmark, awaiting the user's asset approval. It applies only to `frontend/r2.html`, `frontend/src/R2Benchmark.tsx`, `frontend/src/r2.css` and the corrected artwork in `frontend/public/art/r2/`. It does not adopt a new global app system or migrate the child journey. [PRODUCT.md](../../PRODUCT.md) supplies durable product constraints; [direction.md](direction.md) records the approved direction and this surface's brief.

Original matte-clay, 3D-looking characters inhabit layered 2D scenery. Bobo is a brown dog with floppy ears and a blue scarf bearing a cream heart; Pip is a chestnut squirrel with a sculpted curled tail and woven flax belt. Their neutral crown-height relationship is approximately 65%, not a requirement that every crouched action have the same apparent height. Warm upper-left light, a wooden bridge, shallow stream and coral ribbon make the approved world recognizable.

The preview gives the artwork room and keeps adult inspection controls quiet. It uses existing Nunito and Lora rather than establishing a replacement typography system. The approved direction supplies the descriptive language here; no new concept roll or exact UI composition is claimed. The finish review cleared presentation for user art approval only, not production release or approval of the assets.

**Key Characteristics:**

- Matte-clay character volumes and tactile identifying accessories.
- Paper and leaf controls surrounding the artwork.
- Readable source prose beside or below a layered story stage.
- Deliberate, manually controlled performance with a calm still alternative.
- Explicit prototype provenance and separate adult review scope.

## Colors

The UI palette feels like warm paper and subdued woodland ink; the illustration carries the richer character and prop colors.

### Primary

- **Deep Leaf** (`leaf`): controls, links, dialogue and selected-button fills.

### Neutral

- **Warm Paper** (`paper`): page and native select background; text on selected buttons.
- **Forest Ink** (`ink`): default reading text.
- **Muted Woodland Ink** (`muted`): supporting prose, captions, provenance and labels.
- **Soft Leaf Line** (`line`): fine separators and neutral-control borders.
- **Pale Leaf Wash** (`wash`): neutral-button hover feedback.
- **Clay Focus** (`focus`): visible keyboard outline.
- **Warm Sheet** (`sheet`): repeated pose-sheet and animation inspection backgrounds.

The blue scarf, cream heart, chestnut coat, flax belt and coral ribbon belong to artwork identity. They are not extracted as new UI accent tokens. Sidecar tonal ramps are synthesized inspection aids, not additional shipped palette steps.

## Typography

**Display Font:** Lora (with serif fallback).
**Body Font:** Nunito (with sans-serif fallback).

**Character:** Lora provides the gentle storybook heading and dialogue voice; rounded, readable Nunito handles reading, controls and review information. Preserve all four locales' glyphs and punctuation.

### Hierarchy

- **Display:** introductory h1 using the frontmatter's responsive display role.
- **Headline:** section h2 using the headline role; story headings use an observed larger size (30px), reduced on small screens (27px).
- **Title:** h3 for character names and action-frame titles.
- **Body:** ordinary paragraphs have a reading measure of at most 70ch.
- **Story:** source narration uses the story role, reduced on small screens (20px). Pip's dialogue uses Lora in Deep Leaf.
- **Control:** neutral and selected actions use the control role. Compact inspection buttons reduce to 14px; ordinary native select text remains 16px.
- **Note:** development provenance and calm-motion guidance use the note role. Source-page metadata is Nunito (14px).

**The Heading-First Rule.** In this preview, source-page metadata follows the h2. There is no eyebrow or kicker above the story heading.

## Layout

The benchmark is a separate React entrypoint with semantic DOM controls and independent image layers. Its first view prioritizes inspection of the two benchmark scenes with actual page-4/page-6 source prose. This is this surface's composition, not a mandate for every future application screen.

The centered application caps its width (1800px). Desktop main content uses side gutters (4vw); the scene/prose grid divides space (2.25fr / 1fr), has a minimum prose column (260px) and an open gap (32px). At widths of at least 1600px the scene share grows (2.5fr / 1fr) and stage height caps (720px). At 1000px and below, scene and prose stack with a reduced gap (24px). Controls wrap rather than overflow.

At 600px and below, side gutters become fixed (18px), the stage becomes portrait (4:5), typography and gaps tighten, and pose/animation columns stack. The landscape stage is otherwise 3:2. Mobile uses dedicated portrait terrain and adjusted actor placement; the wide-screen portrait control exposes that composition for review. Do not crop the action from the middle of a landscape image.

The spacing entries record reused distances, not a new universal scale. Per-scene actor coordinates, bell placement and work-ledge placement remain local staging choices. Preserve faces, tail, scarf, vine, ribbon and bell when adapting those scenes.

## Elevation & Depth

UI controls and review sections are flat: there are no elevated cards or glass panels. Depth comes from matte-clay shading in the artwork, the warm shared light and separated forest, terrain, contact-shadow, actor/prop and foreground DOM layers. Soft elliptical contact shadows ground the actors; they do not become button or container shadows.

### Shadow Vocabulary

- **Ground contact:** translucent brown fill (`#62472d66`) with a soft blur (4px); the small bell shadow uses a tighter blur (2px). Dimensions and positions belong to each scene.

**The Grounded-Action Rule.** Keep the characters and props on the same believable bank with shared light; do not add decorative UI elevation to imitate the illustration's depth.

## Shapes

Rounded controls are modest and readable; artwork stages and inspection sheets use the broader artwork radius. Navigation has its own slightly smaller corner. Fine borders and horizontal separators organize the preview without enclosing every item in a card. Native checkbox geometry stays native.

The defining organic silhouettes are the original characters' rounded clay forms, floppy ears and sculpted tail. Do not substitute furry rendering for the approved corrected clay assets.

## Components

### Buttons

Quiet, direct inspection actions. Neutral buttons use transparent fill, Deep Leaf text and a Soft Leaf Line border (1px); hover uses Pale Leaf Wash. Selected `aria-pressed="true"` buttons use a Deep Leaf fill and Warm Paper text with a matching border. They retain the selected fill on hover. Standard padding and radius come from the frontmatter.

All buttons have a minimum height (48px), including compact frame steps. Disabled playback controls use reduced opacity (0.5) and the default cursor. A Clay Focus outline (3px) sits outside the control (4px offset). Pause, replay and manual frames stay explicit. Small arrow/play/pause/replay icons accompany readable labels rather than replace them.

### Navigation

A wrapping row of semantic buttons uses the same selected state as other inspection controls, but removes button borders and uses the navigation radius and padding. A Soft Leaf Line below the row separates navigation from content. Mobile reduces horizontal padding (11px), vertical padding (8px), type (14px) and row gap (4px), retaining minimum height and focus.

### Select and Checkbox

The story-language field is a native select with Warm Paper fill, Deep Leaf text, a fine border and minimum height (48px). Checkbox inputs remain native (20px), use the Deep Leaf accent and sit in visible, clickable labels with a minimum height (48px). These controls cover language, portrait inspection, layer visibility and calm motion. No text-input component is present.

### Layered Story Stage

The stage clips artwork within its rounded boundary and isolates image stacking. The sequence is distant forest, bridge/stream/bank, contact shadows, characters and props, then foreground. Screen-reader scene descriptions accompany decorative internal images.

Page 4 holds the thoughtful planning beat: Bobo and Pip are on the bank with a fallen vine, while the coral ribbon remains unreachable across the shallow stream. Page 6 brings Pip's vine work closer while Bobo observes. This preserves the distinction from Bobo's page-5 listening action. The prose is preserved authored demo text, not newly generated evidence.

### Performance Inspection

Four sequential drawings show gather, draw snug, test, then release and hold. Manual playback advances at 400ms intervals through one performance (1.2 seconds), then stops. It pauses when the document is hidden or the view changes. Reduced motion holds a legible final still, disables automatic playback and retains manual stepping; changing a manual frame stops playback.

There is no continuous reading-time parallax, idle bob or looping scale/rotate. The CSS reduced-motion rule removes animations and transitions. The performance remains a prototype tightening/testing beat, not a physically simulated knot.

### Review Disclosure

Native details/summary sections expose reference sheets and story-context evidence. The summary retains a minimum height (48px), readable bold text and keyboard focus. Fine top rules provide separation without cards.

## Do's and Don'ts

### Do:

- **Do** treat this document as an R2-only record awaiting user asset approval.
- **Do** preserve Bobo's blue heart scarf, Pip's woven belt, corrected matte-clay forms and shared upper-left light.
- **Do** keep source-page metadata below the h2 and preserve the source story's page-4/page-6 distinction.
- **Do** retain minimum 48px control heights, visible focus, manual frames and the reduced-motion still.
- **Do** use dedicated portrait terrain and local actor placement to keep the narrative action visible.
- **Do** retain authored-demo and development-benchmark disclosures.

### Don't:

- **Don't** treat this prototype as a full-app redesign, global design adoption or user approval of the assets.
- **Don't** invent cards, text fields or extra UI accents absent from the preview.
- **Don't** promote scene coordinates, bell placement or this page's composition into global application rules.
- **Don't** use continuous decorative motion beside the reading text.
- **Don't** claim the prepared artwork or animation proves live AI accuracy, automated runtime generation or physically simulated knot construction.

Evidence: [normalization.json](normalization.json) and [consistency-evidence.json](consistency-evidence.json) record the asset preparation and measured normalization. The bounded finish review is `C:/workspace/firefly-r2-current/finish-review.md`; it requires no material fixes before user art review and retains production limitations.
