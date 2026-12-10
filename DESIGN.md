---
name: "Firefly Garden / Đom Đóm"
description: "The approved matte-clay story world adopted by the integrated R3 application."
colors:
  paper: "#faf8f2"
  leaf: "#315746"
  ink: "#263f32"
  soft: "#526451"
  line: "#d3dacd"
  wash: "#e9ecdf"
  sheet: "#eee9de"
  focus: "#9d513f"
  primary-on: "#fffdf5"
  primary-hover: "#244838"
  light-fill: "#fbf5e6"
  field-fill: "#fffdf7"
  field-line: "#d8dfcc"
typography:
  display:
    fontFamily: "Lora, serif"
    fontSize: "clamp(27px, 3vw, 40px)"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Lora, serif"
    fontSize: "clamp(27px, 2.2vw, 36px)"
    fontWeight: 500
    lineHeight: 1.3
  title:
    fontFamily: "Lora, serif"
    fontSize: "23px"
    fontWeight: 500
    lineHeight: 1.4
  body:
    fontFamily: "Nunito, sans-serif"
    fontSize: "16px"
    lineHeight: 1.6
  story:
    fontFamily: "Nunito, sans-serif"
    fontSize: "22px"
    lineHeight: 1.75
  control:
    fontFamily: "Nunito, sans-serif"
    fontSize: "16px"
    fontWeight: 800
    letterSpacing: "0.1px"
  note:
    fontFamily: "Nunito, sans-serif"
    fontSize: "14px"
    lineHeight: 1.6
rounded:
  control: "8px"
  field: "9px"
  surface: "12px"
  modal: "16px"
spacing:
  compact: "8px"
  related: "12px"
  standard: "16px"
  comfortable: "20px"
  section: "24px"
  open: "30px"
components:
  button-primary:
    backgroundColor: "{colors.leaf}"
    textColor: "{colors.primary-on}"
    typography: "{typography.control}"
    rounded: "{rounded.surface}"
    padding: "14px 22px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.surface}"
    padding: "14px 22px"
  button-light:
    backgroundColor: "{colors.light-fill}"
    textColor: "{colors.leaf}"
    typography: "{typography.control}"
    rounded: "{rounded.surface}"
    padding: "14px 22px"
  field:
    backgroundColor: "{colors.field-fill}"
    textColor: "{colors.leaf}"
    rounded: "{rounded.field}"
    padding: "12px 14px"
  adult-tab:
    backgroundColor: "transparent"
    textColor: "{colors.leaf}"
    rounded: "{rounded.control}"
    padding: "10px 18px"
  adult-tab-selected:
    backgroundColor: "{colors.leaf}"
    textColor: "{colors.paper}"
  book-card:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
  page-choice:
    textColor: "{colors.leaf}"
    size: "44px"
---

# Design System: Firefly Garden / Đom Đóm

## Overview

**Creative North Star: "A small living story stage"**

Original matte-clay animal friends inhabit a warm, layered picture-book world. Soft sculpted volumes, expressive faces and tactile accessories carry the magic; quiet paper surfaces, leaf-colored actions and generous reading text make the experience approachable for children aged 5–7. This is the approved R2 visual direction adopted by the integrated R3 application on 11 December 2026, not a new world or an R4 expansion.

The garden and reader let the artwork lead. Family preferences, photo uploads and technical evidence use the same materials with calmer task-oriented structure. Their existing controls remain recognizable and semantic. The product's confirmed rejection of generic SaaS presentation, excessive cards, glassmorphism and meaningless motion applies here; legitimate book covers and adult form containers still have a purpose.

Authority: [PRODUCT.md](PRODUCT.md), [R3 direction](docs/r3/DIRECTION.md), the approved [clay reference](docs/r2/raw/reference-clay.png) and [environment master](docs/r2/raw/environment-master.png), and the actual R3 styles/components. The scoped [R2 design record](docs/r2/DESIGN.md) remains historical. This adoption does not claim finished production art for every page: the registered Bobo/Pip story has full layered scenes on pages 4 and 6; its other six pages have labeled contextual portraits. No child usability study, lip-sync certification or live AI quality result follows from this visual record.

**Key Characteristics:**

- Original matte-clay characters, shared warm light and recognizable accessories.
- Independent environment, actor and prop layers with readable story action.
- Warm paper, woodland ink and restrained controls.
- Large semantic actions, visible focus and reachable playback.
- Brief purposeful performances with a calm still alternative.
- Honest distinction between authored artwork and runtime book artifacts.

## Colors

The interface feels like warm paper and subdued woodland ink; the artwork supplies richer character and prop colors. Frontmatter is the normative palette, extracted from the effective R3 cascade rather than obsolete base styles.

### Primary

- **Deep Leaf** (`leaf`): primary actions, links, selected adult tabs and dialogue emphasis.
- **Shaded Leaf** (`primary-hover`): the primary action's hover feedback.

### Neutral

- **Warm Paper** (`paper`): page ground, player surface and modal background; selected-tab text.
- **Forest Ink** (`ink`): story and ordinary reading text.
- **Quiet Woodland Ink** (`soft`): supporting instructions, captions and provenance.
- **Soft Leaf Line** (`line`): separators and quiet action/tab borders.
- **Pale Leaf Wash** (`wash`): memory garden, book containers and quiet hover feedback.
- **Warm Clay Sheet** (`sheet`): contextual portrait and runtime image ground.
- **Cream Action Ink** (`primary-on`): text and icons on primary buttons.
- **Warm Light Fill** (`light-fill`): light action variant.
- **Field Paper** (`field-fill`) and **Field Edge** (`field-line`): native select and access-code field.
- **Clay Focus** (`focus`): the shell's visible keyboard outline; it is an accessibility cue rather than another call-to-action accent.

**The Identity Color Rule.** Character coats and identifying accessories belong to their source identity. The blue heart scarf, flax belt and coral ribbon in the approved Bobo/Pip artwork do not become universal UI accents or permission to recolor a live animal.

Synthesized sidecar tonal ramps are inspection aids, not additional shipped colors.

## Typography

**Display Font:** Lora (with serif fallback).
**Body Font:** Nunito (with sans-serif fallback).

**Character:** restrained literary headings meet rounded, legible reading and control text. Preserve Vietnamese diacritics and French/Spanish punctuation. Fonts are bundled locally; the sidecar uses the same stacks without external imports.

### Hierarchy

- **Display:** the garden invitation uses the responsive display role; small phones reduce it further (25px).
- **Headline:** reader titles use the responsive headline role. Adult dialog titles are slightly quieter (28px; 27px on mobile); the shelf heading is larger (36px; 30px on mobile).
- **Title:** book titles use the title role. Garden names vary with available space (24px desktop, 21px mobile, 19px on narrow phones).
- **Body:** adult instructions and ordinary controls use readable body-sized text. Adult introductory prose uses the body line-height.
- **Story:** the source story remains DOM text using the story role; intermediate stacked widths increase it slightly (23px). The stacked text region caps at 75ch.
- **Control:** primary actions use the bold control role. Navigation and text actions use a lighter emphasis (700); ordinary native fields retain normal-weight text.
- **Note:** captions, demo disclosures and technical supporting text use the note role. Context is visible without becoming a competing headline.

**The Quiet Metadata Rule.** Keep story-part and page context in ordinary sentence-case text. Do not reintroduce decorative eyebrow labels above headings or spread uppercase lettering through the child journey.

## Layout

The reusable spatial principle is a readable stage with a clear next action, not a universal page composition. The garden shows its five semantic friend targets in a continuous environment; it does not wrap each sprite in a generic card. A shelf is a collection of books and appropriately uses book-cover cards. Adult work uses clearly named family and technical tabs, native fields and disclosures.

The garden caps its width (1800px), uses viewport-aware height and keeps compact navigation around the scene. The reader caps its width (1600px); desktop art/prose columns divide space (2fr / 1fr) with a minimum prose column (280px) and open gap (30px). At 1050px and below the reader stacks and caps its width (1000px). The shelf caps its width (1300px), with three columns becoming one on mobile. The frontmatter spacing entries record reused distances, not a rigid universal grid.

At 600px and below, full scenes change from landscape (3:2) to portrait (4:5), using dedicated portrait terrain and deliberate actor placement. Context portraits and runtime image stages become square. The mobile player is fixed above the safe area; reader bottom padding (130px) keeps following content reachable. At 360px and below, control padding and type tighten to preserve access. Wrap secondary controls rather than clip them.

**The Visible Action Rule.** Responsive staging must preserve faces, identifying accessories and the story's important objects. Use appropriate terrain and local composition rather than center-cropping a landscape. Exact character coordinates, prop positions and page-4/page-6 composition remain scene-specific, never global tokens.

## Elevation & Depth

Depth belongs primarily to the matte-clay artwork and its shared light. Separate forest, terrain, soft contact shadows, actors/props and foreground make the stage dimensional. Quiet book containers rely on tonal separation without a hover lift. Modals and transient readiness messages may use soft ambient shadows. The application has no glass backdrop treatment.

### Shadow Vocabulary

- **Soft action rest** (`0 4px 12px #263f3220`): the effective R3 primary, secondary and light button shadow.
- **Soft action hover** (`0 5px 16px #263f322b`): the same action variants on hover.
- **Opening status** (`0 10px 40px #263f3240`): temporary book-readiness message.
- **Modal separation** (`0 25px 90px #1e2b3250`): the inherited soft dialog elevation.
- **Ground contact:** blurred translucent brown ellipses ground actors/props; their dimensions and placement belong to individual scenes.

**The Soft Depth Rule.** Keep button depth diffuse. The inherited zero-blur block shadows were a reviewed defect and are overridden in R3; they are not part of the adopted system.

## Shapes

Controls use modest rounded corners; broad artwork and book surfaces use the surface radius. Native fields have their own slightly tighter radius. Adult dialogs use the modal radius, reducing on mobile (14px). Page choices remain circular. Fine borders separate controls and fields without boxing every passage or character.

Organic character silhouettes are real matte-clay assets, not CSS blobs, flat substitute icons or furry reinterpretations. Bobo's floppy ears and blue heart scarf and Pip's sculpted curled tail and woven belt are identifying details of the approved story presentation. Their neutral crown relationship is approximately 65%; crouching action is allowed to change apparent height. This reference relationship does not constrain every future cast member.

## Components

### Buttons

Direct, reassuring actions use the primary, secondary and light variants in the frontmatter. The secondary variant is the existing quiet transparent treatment, not a newly invented filled style. Quiet contextual actions and adult tabs use a fine line border, control corners and leaf text; wash gives hover feedback. Selected adult tabs use leaf fill and paper text.

Core child actions retain minimum height (48px); page choices are explicit circular targets (44px). Icon-only back, replay and close controls have accessible names. The shell focus outline uses Clay Focus (3px) with an outside offset (4px). Hidden native toggles/upload controls also retain their existing visible focus treatment. Disabled actions reduce opacity and keep a default cursor. Hover does not cause a book or character to jump; the inherited small press response is not an idle animation.

### Navigation

Compact semantic navigation keeps garden, shelf and adult entry reachable. Text navigation uses leaf/quiet ink with the existing selected underline; mobile wraps it into a second row. Family and technical tabs use `aria-pressed` selection and remain separate named tasks, not account navigation or a new authentication system.

### Book Covers and Memory Garden

Book cards are legitimate content containers: warm-sheet image area, pale-leaf details, literary title and quiet metadata. They use the surface radius and no raised hover shadow. Completion flowers record local memories without pressure mechanics.

**The Book Artifact Rule.** A live, unmatched or metadata-incomplete shelf book uses its own `book.image`. Clay covers are limited to recognized authored `sample-` demo books with exact known species/color matches. The reader's Bobo/Pip presentation additionally matches source story segments, speakers, areas and identity. Never substitute a default friend because only a character name matches.

### Inputs and Uploads

Native selects and the optional adult access-code field use field paper, leaf text, a fine field border and the field radius. Native checkboxes power auto-turn and voice preferences; the visible switch track is a labeled control, never a standalone decorative switch. Photo upload remains a large dashed target with a real file input. Family controls, technical details and artifact links remain the existing tools; this document does not introduce accounts, a payment flow or provider credentials in the frontend.

### Dialogs and Readiness

Paper dialogs have broad rounded corners, a soft backdrop and a clearly named close action. Preserve the existing keyboard focus management, overlay playback suspension and return path. Readiness status shows real progress with short child-facing guidance; diagnostics and raw artifacts stay in adult technical views. Errors offer honest recovery without removing manual reading or navigation.

### Layered Story Stage

Real raster scenery and transparent sprites occupy separate layers. The registered authored Bobo/Pip adventure uses full scenes on pages 4 and 6; other pages explicitly show contextual portraits. Other books retain their runtime illustration or character artifact. Decorative internal images sit inside an accessible scene description; source prose stays selectable DOM text and retains its actual content language.

Page 4 preserves the planning beat, fallen vine and unreachable coral ribbon across the shallow gap. Page 6 brings Pip's loop-tightening action closer while Bobo watches. These are approved narrative examples, not a universal template for later stories. The prepared art is labeled development artwork and does not establish live generation accuracy.

### Reader and Performance

Pause, replay, previous/next, numbered pages, exit and auto-turn remain reachable. Word highlighting follows measured timings only; the visual system never supplies estimated word positions. The current Pip action is a single four-frame performance at 400ms intervals, triggered by deliberate replay or an audio-start cue, then held. It stops under suspending overlays or document hiding. Reduced motion holds the legible final still and disables performance playback; R3 does not expose R2's manual frame inspector.

Brief scene arrival (220ms opacity) and flower reveal (650ms clipping) provide contextual feedback only when motion is allowed. No continuous parallax, bobbing, scaling or rotation runs alongside reading. This performance is neither continuous knot physics nor certified mouth synchronization.

## Do's and Don'ts

### Do:

- **Do** use the approved matte-clay world as the R3 application foundation and preserve its source provenance.
- **Do** keep story text, playback and semantic actions readable around the artwork.
- **Do** preserve runtime species, color and book imagery outside exact authored presentation matches.
- **Do** adapt real layers and local staging to keep narrative action visible on portrait screens.
- **Do** retain large core controls, visible focus, reduced-motion stills and manual reading/navigation.
- **Do** label authored demos, contextual portraits and development artwork honestly.

### Don't:

- **Don't** turn garden friends into generic sprite cards or add marketing sections before selection.
- **Don't** reintroduce decorative eyebrow labels, glass panels or hard zero-blur button shelves.
- **Don't** replace a live or unmatched book's imagery with a default clay friend.
- **Don't** promote benchmark coordinates, one page's composition or R4 assets into universal rules.
- **Don't** run decorative loops or parallax beside reading text.
- **Don't** claim eight full production scenes, lip-sync, child-study validation or live AI accuracy from this adoption.

The R3 finish review requested two material fixes: shelf identity routing and hard action shadows. Its follow-up ship verdict cleared those two fixes without a visible introduced regression; it was not a new whole-product certification. The remaining six portrait pages and absent child study are declared limits, not adopted defects or a request to expand beyond R3.
