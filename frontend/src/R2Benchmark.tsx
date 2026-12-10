import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import { r2Story } from "./r2Story";

const art = "/art/r2/";
const views = [
  "Story scenes",
  "Character references",
  "Poses & expressions",
  "Animation",
  "Environment",
] as const;
type View = (typeof views)[number];
type Locale = keyof typeof r2Story;
const states = [
  "Neutral",
  "Greeting",
  "Following",
  "Surprised",
  "Thinking",
  "Listening",
  "Helping",
  "Gentle happiness",
];
const frames = [
  "Gather the ends",
  "Draw the vine snug",
  "Test the loop",
  "Release and hold",
];
const layers = [
  "Distant forest",
  "Bridge, stream & bank",
  "Contact shadows",
  "Characters & props",
  "Foreground",
];

function usePerformance(reduced: boolean) {
  const [frame, setFrame] = useState(3);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (reduced) {
      setPlaying(false);
      setFrame(3);
    }
  }, [reduced]);
  useEffect(() => {
    if (!playing || reduced) return;
    if (frame === 3) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => setFrame((f) => Math.min(f + 1, 3)),
      400,
    );
    return () => window.clearTimeout(timer);
  }, [frame, playing, reduced]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  return {
    frame,
    playing,
    setFrame: (f: number) => {
      setPlaying(false);
      setFrame(f);
    },
    pause: () => setPlaying(false),
    play: () => {
      if (!reduced) {
        if (frame === 3) setFrame(0);
        setPlaying(true);
      }
    },
    replay: () => {
      setFrame(reduced ? 3 : 0);
      setPlaying(!reduced);
    },
  };
}

function Sprite({
  name,
  className = "",
  alt = "",
  eager = false,
}: {
  name: string;
  className?: string;
  alt?: string;
  eager?: boolean;
}) {
  return (
    <img
      className={className}
      src={`${art}${name}.png`}
      alt={alt}
      width="512"
      height="512"
      loading={eager ? "eager" : "lazy"}
      draggable="false"
    />
  );
}

function Stage({
  page,
  frame,
  shown = layers.map(() => true),
  portrait = false,
  environment = false,
}: {
  page: 4 | 6;
  frame: number;
  shown?: boolean[];
  portrait?: boolean;
  environment?: boolean;
}) {
  return (
    <div
      className={`r2-stage ${portrait ? "portrait" : ""} page-${page}`}
      role="img"
      aria-label={
        environment
          ? "A low wooden bridge across a shallow brook, quiet forest behind and a broad sandy bank in front."
          : page === 4
            ? "Thoughtful brown dog Bobo and smaller squirrel Pip on the bank. Pip has found a fallen vine. The coral ribbon rests out of reach across the shallow stream on a stone ledge. A small bell is on their bank."
            : "Pip draws a green vine loop snug around the coral ribbon and the tiny brass bell. Bobo watches attentively beside him on the same sandy bank."
      }
    >
      {shown[0] && (
        <img
          className="r2-scenery forest"
          src={`${art}forest.png`}
          alt=""
          width="1536"
          height="1024"
        />
      )}
      {shown[1] && (
        <picture>
          <source
            media="(max-width: 600px)"
            srcSet={`${art}terrain-portrait.png`}
          />
          <img
            className="r2-scenery terrain"
            src={`${art}${portrait ? "terrain-portrait" : "terrain"}.png`}
            alt=""
            width="1536"
            height="1024"
          />
        </picture>
      )}
      {!environment && shown[2] && (
        <>
          <span className="r2-contact bobo-contact" />
          <span className="r2-contact pip-contact" />
          {page === 4 && <span className="r2-contact bell-contact" />}
        </>
      )}
      {!environment && shown[3] && (
        <div className="r2-actors">
          <Sprite
            eager
            name={page === 4 ? "bobo-5" : "bobo-support-1"}
            className="r2-bobo"
          />
          <Sprite
            eager
            name={page === 4 ? "pip-5" : `pip-action-${frame + 1}`}
            className="r2-pip"
          />
          {page === 4 && (
            <>
              <img className="r2-ribbon" src={`${art}ribbon.png`} alt="" />
              <img className="r2-bell" src={`${art}bell.png`} alt="" />
            </>
          )}
        </div>
      )}
      {shown[4] && (
        <img
          className="r2-scenery foreground"
          src={`${art}foreground.png`}
          alt=""
          width="1536"
          height="1024"
        />
      )}
    </div>
  );
}

function PerformanceControls({
  performance,
  reduced,
}: {
  performance: ReturnType<typeof usePerformance>;
  reduced: boolean;
}) {
  return (
    <div className="r2-performance">
      <div className="r2-control-row">
        <button
          disabled={reduced}
          onClick={performance.playing ? performance.pause : performance.play}
        >
          {performance.playing ? <Pause size={18} /> : <Play size={18} />}
          {performance.playing ? "Pause" : "Play once"}
        </button>
        <button disabled={reduced} onClick={performance.replay}>
          <RotateCcw size={18} />
          Replay
        </button>
        <span>
          {reduced
            ? "Reduced motion · manual frames available"
            : "One 1.2-second performance, then a held pose"}
        </span>
      </div>
      <div className="r2-frame-buttons" aria-label="Inspect animation frames">
        {frames.map((name, i) => (
          <button
            key={name}
            aria-pressed={performance.frame === i}
            onClick={() => performance.setFrame(i)}
          >
            {i + 1}. {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function R2Benchmark() {
  const [view, setView] = useState<View>("Story scenes");
  const [page, setPage] = useState<4 | 6>(4);
  const [locale, setLocale] = useState<Locale>("en");
  const [pose, setPose] = useState(0);
  const [reference, setReference] = useState(1);
  const [portrait, setPortrait] = useState(false);
  const [shown, setShown] = useState(layers.map(() => true));
  const [systemReduced, setSystemReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [calm, setCalm] = useState(false);
  const reduced = systemReduced || calm;
  const performance = usePerformance(reduced);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSystemReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const source = r2Story[locale].pages.find((p) => p.number === page)!;
  function changeView(next: View) {
    performance.pause();
    setView(next);
  }

  return (
    <div className="r2-app">
      <a className="r2-skip" href="#r2-content">
        Skip to artwork
      </a>
      <header className="r2-header">
        <a href="/" className="r2-brand">
          <ArrowLeft size={18} />
          Firefly Garden
        </a>
        <span>R2 · Art benchmark</span>
        <a href="#r2-review">Review notes</a>
      </header>
      <main>
        <div className="r2-intro">
          <h1>A little knot. Two good friends.</h1>
          <p>Bobo & Pip at Stream Bridge</p>
        </div>
        <nav className="r2-nav" aria-label="Benchmark views">
          {views.map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => changeView(v)}
            >
              {v}
            </button>
          ))}
        </nav>
        <section id="r2-content" tabIndex={-1} aria-label={view}>
          {view === "Story scenes" && (
            <>
              <div className="r2-toolbar">
                <div
                  className="r2-control-row"
                  aria-label="Story benchmark pages"
                >
                  <button
                    aria-pressed={page === 4}
                    onClick={() => {
                      performance.pause();
                      setPage(4);
                    }}
                  >
                    Page 4 · A gentle plan
                  </button>
                  <button
                    aria-pressed={page === 6}
                    onClick={() => {
                      performance.pause();
                      performance.setFrame(3);
                      setPage(6);
                    }}
                  >
                    Page 6 · A little knot
                  </button>
                </div>
                <label>
                  <input
                    type="checkbox"
                    checked={portrait}
                    onChange={(e) => setPortrait(e.target.checked)}
                  />
                  Portrait staging on wide screens
                </label>
              </div>
              <div className="r2-scene-layout">
                <Stage
                  page={page}
                  frame={performance.frame}
                  portrait={portrait}
                />
                <aside className="r2-prose">
                  <h2>
                    {page === 4 ? "A gentle plan" : "A little knot helps"}
                  </h2>
                  <p className="r2-page-label">
                    The Little Ribbon Adventure · Page {page}
                  </p>
                  <div lang={locale}>
                    {source.segments.map((s) => (
                      <p
                        key={s.id}
                        data-segment-id={s.id}
                        className={s.speaker === "pip" ? "r2-dialogue" : ""}
                      >
                        {s.text}
                      </p>
                    ))}
                  </div>
                  <label className="r2-locale">
                    Story language
                    <select
                      value={locale}
                      onChange={(e) => setLocale(e.target.value as Locale)}
                    >
                      <option value="en">English</option>
                      <option value="vi">Tiếng Việt</option>
                      <option value="fr-FR">Français</option>
                      <option value="es-ES">Español</option>
                    </select>
                  </label>
                  <p className="r2-note">
                    Preserved authored demo text. Artwork is a development
                    benchmark.
                  </p>
                  <button
                    className="r2-next"
                    onClick={() => {
                      performance.pause();
                      setPage(page === 4 ? 6 : 4);
                    }}
                  >
                    {page === 4 ? "See Pip’s solution" : "Back to the problem"}
                    {page === 4 ? (
                      <ArrowRight size={18} />
                    ) : (
                      <ArrowLeft size={18} />
                    )}
                  </button>
                </aside>
              </div>
              {page === 6 ? (
                <PerformanceControls
                  performance={performance}
                  reduced={reduced}
                />
              ) : (
                <p className="r2-caption">
                  The ribbon is across the gap. Pip has found a fallen vine.
                  They pause to think; Bobo’s listening skill comes on page 5.
                </p>
              )}
            </>
          )}
          {view === "Character references" && (
            <>
              <div className="r2-section-heading">
                <h2>Meet Bobo & Pip</h2>
                <p>One ground plane. Shared light. Two distinct silhouettes.</p>
              </div>
              <div className="r2-control-row r2-view-controls">
                {[
                  "Front",
                  "Three-quarter",
                  "Profile",
                  "Rear three-quarter",
                ].map((v, i) => (
                  <button
                    key={v}
                    aria-pressed={reference === i}
                    onClick={() => setReference(i)}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <div
                className="r2-duo"
                role="img"
                aria-label={`Bobo and Pip, ${["front", "three-quarter", "profile", "rear three-quarter"][reference]} reference, Pip approximately 65 percent of Bobo’s crown height.`}
              >
                <Sprite
                  eager
                  name={`bobo-ref-${reference + 1}`}
                  className="duo-bobo"
                />
                <Sprite
                  eager
                  name={`pip-ref-${reference + 1}`}
                  className="duo-pip"
                />
              </div>
              <div className="r2-duo-labels">
                <div>
                  <h3>Bobo</h3>
                  <p>
                    Brown dog · patient listener
                    <br />
                    Blue scarf, cream heart, soft floppy ears
                  </p>
                </div>
                <div>
                  <h3>Pip</h3>
                  <p>
                    Chestnut squirrel · resourceful knot-maker
                    <br />
                    Fluffy curled tail and woven flax belt
                  </p>
                </div>
              </div>
              <details>
                <summary>Open the original reference sheet</summary>
                <img
                  className="r2-sheet"
                  src="/art/r2/reference-sheet.png"
                  alt="Original generated front, three-quarter, profile and rear reference rows. Raw row sizes are normalized in the pair above."
                />
              </details>
            </>
          )}
          {view === "Poses & expressions" && (
            <>
              <div className="r2-section-heading">
                <h2>Small gestures, clear intentions</h2>
                <p>
                  Contextual pose changes. These eight states are not a
                  continuous animation.
                </p>
              </div>
              <div className="r2-pose-selector" aria-label="Character states">
                {states.map((s, i) => (
                  <button
                    key={s}
                    aria-pressed={pose === i}
                    onClick={() => setPose(i)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="r2-duo">
                <Sprite
                  eager
                  name={`bobo-${pose + 1}`}
                  className="duo-bobo"
                  alt={`Bobo: ${states[pose]}`}
                />
                <Sprite
                  eager
                  name={`pip-${pose + 1}`}
                  className="duo-pip"
                  alt={`Pip: ${states[pose]}`}
                />
              </div>
              <p className="r2-caption">
                {pose === 5
                  ? "Page 5: Bobo attends to the ribbon’s soft rustle. Pip listens to his friend."
                  : pose === 6
                    ? "Page 6: Pip secures the loop; Bobo watches and supports."
                    : `${states[pose]} · consistent species, brown/chestnut coat, accessories and upper-left light.`}
              </p>
              <h3>Complete pose sheets</h3>
              <div className="r2-pose-sheets">
                {["bobo", "pip"].map((name) => (
                  <figure key={name}>
                    <img
                      src={`${art}${name}-pose-sheet.png`}
                      alt={`${name} eight contextual poses: ${states.join(", ")}`}
                      loading="lazy"
                    />
                    <figcaption>
                      {name === "bobo" ? "Bobo" : "Pip"} · row-major order
                      matches the state controls
                    </figcaption>
                  </figure>
                ))}
              </div>
            </>
          )}
          {view === "Animation" && (
            <>
              <div className="r2-section-heading">
                <h2>A loop, made carefully</h2>
                <p>
                  Four sequential drawings: gather, draw snug, test, release.
                  Manually triggered and held at the end.
                </p>
              </div>
              <div className="r2-animation-view">
                <div className="r2-action-stage">
                  <Sprite
                    eager
                    name={`pip-action-${performance.frame + 1}`}
                    alt={`Pip animation frame ${performance.frame + 1}: ${frames[performance.frame]}`}
                  />
                </div>
                <div>
                  <h3>{frames[performance.frame]}</h3>
                  <p>
                    Pip’s paws and expression perform the action. His tail, feet
                    and body remain grounded.
                  </p>
                  <PerformanceControls
                    performance={performance}
                    reduced={reduced}
                  />
                  <p className="r2-note">
                    A prototype tightening and testing beat, not a physically
                    simulated knot. Inspect contact and shape continuity frame
                    by frame.
                  </p>
                  <a
                    href={`${art}pip-action-strip.png`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open the normalized four-frame strip
                  </a>
                </div>
              </div>
              <div className="r2-frame-gallery">
                {frames.map((f, i) => (
                  <button
                    key={f}
                    aria-pressed={performance.frame === i}
                    onClick={() => performance.setFrame(i)}
                  >
                    <Sprite name={`pip-action-${i + 1}`} />
                    <span>
                      {i + 1}. {f}
                    </span>
                  </button>
                ))}
              </div>
              <details>
                <summary>
                  Four story contexts from the existing pipeline
                </summary>
                <p>
                  Separate from the continuous performance above: p1 greeting,
                  p3 following, p5 listening, p8 gentle happiness. Prepared
                  assets demonstrate the visual vocabulary; they do not
                  establish automated runtime generation.
                </p>
                <div className="r2-frame-gallery">
                  {[2, 3, 6, 8].map((n, i) => (
                    <figure key={n}>
                      <Sprite
                        name={`bobo-${n}`}
                        alt={`Bobo, page ${[1, 3, 5, 8][i]}`}
                      />
                      <figcaption>
                        Page {[1, 3, 5, 8][i]} · {states[n - 1]}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </details>
            </>
          )}
          {view === "Environment" && (
            <>
              <div className="r2-section-heading">
                <h2>A quiet place for a small adventure</h2>
                <p>
                  Independent image layers, shared camera and warm light. No
                  continuous parallax while reading.
                </p>
              </div>
              <div className="r2-layer-controls">
                {layers.map((l, i) => (
                  <label key={l}>
                    <input
                      type="checkbox"
                      checked={shown[i]}
                      onChange={(e) =>
                        setShown((current) =>
                          current.map((v, n) =>
                            n === i ? e.target.checked : v,
                          ),
                        )
                      }
                    />
                    {l}
                  </label>
                ))}
              </div>
              <Stage page={4} frame={3} shown={shown} />
              <p className="r2-caption">
                Forest → middle-ground plants, stream, bridge & bank → separate
                contact shadows → characters & props → foreground. Mid-ground
                and terrain remain one plate in this benchmark.
              </p>
            </>
          )}
        </section>
        <div className="r2-motion-pref">
          <label>
            <input
              type="checkbox"
              checked={calm}
              onChange={(e) => setCalm(e.target.checked)}
            />
            Use reduced-motion preview
          </label>
          <span>
            {systemReduced
              ? "System reduced motion is active."
              : "No motion starts automatically."}
          </span>
        </div>
        <section id="r2-review" className="r2-review">
          <h2>For the art review</h2>
          <p>
            Original development assets made with built-in ImageGen, then
            normalized for this preview. No runtime AI generation, accuracy,
            scored animation evidence or child testing is claimed.
          </p>
          <details>
            <summary>Consistency, provenance & remaining work</summary>
            <p>
              The raw sheets, exact prompts, reference links, source-story
              hashes and shared-scale measurements are saved in{" "}
              <code>docs/r2</code>. Pip is staged at approximately 65% of Bobo’s
              standing height. Crouching lowers his crown naturally.
            </p>
            <p>
              The selected finish uses smooth matte clay with sculpted tail
              locks and woven accessories. Small eye and tail variations, prop
              size continuity and exact loop topology still need art approval.
              The animation shows a tightening beat with a preformed loop; it
              does not depict the full knot construction.
            </p>
            <p>
              R3 should begin only after approval: migrate one garden-to-reader
              journey while retaining R0/R1 playback, recovery, languages,
              provenance, controls and reduced-motion behavior. Future
              photo-generated heroes must retain Part A’s species and color,
              rather than inheriting this benchmark’s brown coat.
            </p>
          </details>
        </section>
      </main>
      <footer className="r2-footer">
        <span>R2 stops here · benchmark for review</span>
        <a href="/">Return to the existing application</a>
      </footer>
    </div>
  );
}
