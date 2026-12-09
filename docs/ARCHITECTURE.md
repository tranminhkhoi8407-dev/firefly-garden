# Architecture

The [two-page architecture PDF](ARCHITECTURE.pdf) is the fixed-layout handoff. Its editable source is [ARCHITECTURE.html](ARCHITECTURE.html).

The CLI and FastAPI call the same Python pipeline. React displays the world and reads produced artifacts; it never owns provider credentials. Strict Pydantic contracts separate image recognition, story structure, quality findings and audio timing.

```mermaid
flowchart TD
  A[Photo batch] --> B[Scan and unknown gate]
  B -->|supported| C[Character and identity check]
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

Structured Outputs constrain the shape of model responses. Deterministic checks count pages/words, compare names/speakers and enforce structural alignment. A semantic critic checks causality, fidelity, naturalness and safety; repairs receive the specific findings and have a strict round limit. These checks improve reliability but are not independent proof of quality; a candidate must inspect real outputs.

Measured ASR/eSpeak events are mapped from respelled speech tokens back to original display words. Unmatched words stay unhighlighted. Required live alignment rejects insufficient coverage rather than inventing timing.

The product uses five distinct visual identities and values, a 15-20-second skippable prologue, contextual guidance, large tap targets, automatic processing and auto-turn narration. The child can pause/replay/go back. Uploads, key status, quality reports and run files live in the adult area.

Deliberate limits: a single local worker instead of a distributed queue; filesystem artifacts rather than a service database; no authentication system beyond an optional local adult token; prompts instead of eight additional paid illustrations; a tiny, explicitly caveated recognition test set. The fixture mode is independently labeled and makes no model-quality claim.
