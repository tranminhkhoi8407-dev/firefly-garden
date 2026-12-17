# Architecture

The [two-page architecture PDF](ARCHITECTURE.pdf) is the fixed-layout handoff. Its source is [ARCHITECTURE.tex](ARCHITECTURE.tex): `tectonic -X compile docs/ARCHITECTURE.tex` (XeLaTeX also works) builds the two-page brief; switching `\brieftrue` to `\brieffalse` builds the longer six-page technical reference.

The CLI and FastAPI call the same Python pipeline. React displays the world and reads produced artifacts; it never owns provider credentials. Strict Pydantic contracts separate image recognition, story structure, quality findings and audio timing.

```mermaid
flowchart TD
  A[Photo batch] --> B[Scan and unknown gate]
  B -->|supported| C[2.5D painting, 3D portrait and identity check]
  B -->|unknown| U[Skip this input]
  C --> D[Outline and English story]
  D --> E[Review and bounded repair]
  E --> F[Three target translations]
  F --> G[Review, repair and back translation]
  G --> H[Sprites and page prompts]
  H --> I[Pronunciation, cached speech and alignment]
  I --> J[JSON, audio, viewer and run evidence]
  E -. failed checks .-> X[Retain evidence and fail this input]
  G -. failed checks .-> X
```

Each stage records timestamps and duration, then commits a checkpoint only after its output files exist. A checkpoint includes dependency hashes and artifact checksums. Repeating a batch reuses completed work; failure is isolated to one input. Audio has a separate content-addressed cache so a late alignment failure does not force another paid speech call.

Structured Outputs constrain the shape of model responses. Deterministic checks count pages/words, compare names/speakers and enforce structural alignment. A semantic critic checks causality, fidelity, naturalness and safety; repairs receive the specific findings and have a strict round limit (two rounds, plus up to two while no draft meets the brief). Only a broken rule of the brief or a safety finding stops a book; the project's own stricter rules are listed in `PROJECT_RULES` and leave a flag. The best draft that met the brief is kept, so a later repair cannot turn it into a failure. These checks improve reliability but are not independent proof of quality; a candidate must inspect real outputs.

Speech uses one fixed Edge neural voice per language (a second one for the supporting character's lines). Names are respelled for speech only; the voice engine's word-boundary times are mapped back to the displayed words, and words without a measured time stay unhighlighted rather than getting invented times.

The world bible has five garden friends, each with a name, slogan and skill: the photo animal's friend is the main character and one friend of another species, chosen for the story topic, is the supporting character. The location has five areas. Pip, Uma and Teo, and two extra places (`config/demo-areas.json`), belong only to the authored demo books.

The product gives children large tap targets, automatic processing and auto-turn narration; the child can pause, replay and go back. Uploads, key status, quality reports and run files live in the adult area.

Deliberate limits: a single local worker instead of a distributed queue; filesystem artifacts rather than a service database; no authentication beyond an optional local adult token; illustration prompts for every page instead of eight paid images per book (scene images are an option); a small, explicitly caveated recognition test set. The demo mode is labeled and makes no model-quality claim.
