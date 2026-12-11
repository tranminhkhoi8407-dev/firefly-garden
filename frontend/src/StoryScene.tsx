import { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Pause,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { getUi } from "./i18n";
import { presentationFor, sprite } from "./presentation";
import {
  getHotspotsForPage,
  getSceneInteraction,
  resolveSceneMode,
  type HotspotDef,
} from "./scenes";
import { soundscape } from "./soundscape";
import type { Book, Page, PerformanceSegment } from "./types";

export function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  return reduced;
}

export function CharacterSprite({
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
      src={sprite(name)}
      srcSet={`${sprite(name + "-320")} 320w, ${sprite(name)} 512w`}
      sizes="(max-width: 600px) 34vw, 300px"
      width="512"
      height="512"
      loading={eager ? "eager" : "lazy"}
      alt={alt}
      draggable="false"
    />
  );
}

export function Scenery({ garden = false }: { garden?: boolean }) {
  return (
    <>
      <img
        className="scene-layer scene-forest"
        src={sprite("forest-1280")}
        srcSet={`${sprite("forest-768")} 768w, ${sprite("forest-1280")} 1280w`}
        sizes="100vw"
        alt=""
      />
      <picture>
        <source
          media="(max-width: 600px)"
          srcSet={`${sprite("terrain-portrait-480")} 480w, ${sprite("terrain-portrait-768")} 768w`}
          sizes="100vw"
        />
        <img
          className="scene-layer scene-terrain"
          src={sprite("terrain-1280")}
          srcSet={`${sprite("terrain-768")} 768w, ${sprite("terrain-1280")} 1280w`}
          sizes={garden ? "100vw" : "75vw"}
          alt=""
        />
      </picture>
      <img
        className="scene-layer scene-foreground"
        src={sprite("foreground-1280")}
        srcSet={`${sprite("foreground-768")} 768w, ${sprite("foreground-1280")} 1280w`}
        sizes="100vw"
        alt=""
      />
    </>
  );
}

export default function StoryScene({
  book,
  current,
  playing,
  cue,
  suspended,
  name,
  locale = "vi",
  activeSegment = null,
  spokenSpeakerId = null,
  spokenText = null,
  spokenSpeakerLabel = null,
  theaterMode = false,
  onToggleTheater,
  onSelectHotspot,
  selectedHotspotId = null,
  onAwardSpark,
}: {
  book: Book;
  current: Page;
  playing: boolean;
  cue: number;
  suspended: boolean;
  name: string;
  locale?: string;
  activeSegment?: PerformanceSegment | null;
  spokenSpeakerId?: string | null;
  spokenText?: string | null;
  spokenSpeakerLabel?: string | null;
  theaterMode?: boolean;
  onToggleTheater?: () => void;
  onSelectHotspot?: (hotspot: HotspotDef) => void;
  selectedHotspotId?: string | null;
  onAwardSpark?: (sparkId: string) => void;
}) {
  const ui = getUi(locale);
  const reduced = useReducedMotion();
  const registered = presentationFor(book);
  const mode = resolveSceneMode(book, current.number);
  const full = mode === "bobo-full";
  const action = !!registered && current.number === 6;

  const [frame, setFrame] = useState(3),
    [active, setActive] = useState(false),
    [manual, setManual] = useState(false),
    [failed, setFailed] = useState(false);

  // Periodic animation beat while playing video narration so characters visibly act
  const [animBeat, setAnimBeat] = useState(false);

  // Direct character-to-character interaction state
  const [mainBubble, setMainBubble] = useState<string | null>(null);
  const [pipBubble, setPipBubble] = useState<string | null>(null);
  const [hoppingActor, setHoppingActor] = useState<"main" | "pip" | "both" | null>(
    null,
  );
  const interactionTimers = useRef<number[]>([]);

  function clearInteractionTimers() {
    interactionTimers.current.forEach((id) => window.clearTimeout(id));
    interactionTimers.current = [];
  }

  useEffect(() => {
    clearInteractionTimers();
    setMainBubble(null);
    setPipBubble(null);
    setHoppingActor(null);
    return clearInteractionTimers;
  }, [book.id, current.number, locale]);

  useEffect(() => {
    if (!playing || suspended || reduced) {
      setAnimBeat(false);
      return;
    }
    const id = window.setInterval(() => setAnimBeat((b) => !b), 650);
    // Automatically sequence character chat when playing story video
    const t = window.setTimeout(() => {
      triggerDialogue("main");
    }, 400);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(t);
    };
  }, [playing, suspended, reduced]);

  useEffect(() => {
    if (action && playing && cue > 0 && !reduced && !suspended) {
      setFrame(0);
      setActive(true);
      setManual(false);
    }
  }, [cue]);

  useEffect(() => {
    if (suspended || reduced || (!playing && !manual)) setActive(false);
    if (reduced) setFrame(3);
  }, [playing, suspended, reduced, manual]);

  useEffect(() => {
    if (!active) return;
    if (frame === 3) {
      setActive(false);
      setManual(false);
      return;
    }
    const timer = setTimeout(() => setFrame((f) => f + 1), 400);
    return () => clearTimeout(timer);
  }, [active, frame]);

  useEffect(() => {
    if (!action || reduced) return;
    const usefulWidth =
      (innerWidth <= 600 ? innerWidth * 0.34 : 300) * devicePixelRatio;
    const suffix = usefulWidth <= 320 ? "-320" : "";
    const images = [1, 2, 3, 4].map((i) => {
      const image = new Image();
      image.src = sprite(`pip-action-${i}${suffix}`);
      return image;
    });
    return () => {
      images.forEach((image) => {
        image.onload = null;
      });
    };
  }, [action, reduced]);

  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        setActive(false);
        setManual(false);
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);

  const [transitioning, setTransitioning] = useState<"next" | "prev" | null>(null);
  const prevPageRef = useRef(current.number);

  useEffect(() => {
    if (prevPageRef.current !== current.number) {
      const dir = current.number > prevPageRef.current ? "next" : "prev";
      prevPageRef.current = current.number;
      setTransitioning(dir);
      const timer = window.setTimeout(() => setTransitioning(null), 650);
      return () => window.clearTimeout(timer);
    }
  }, [current.number]);

  const fallbackPoses: Record<number, [number, number]> = {
    1: [2, 2],
    2: [8, 1],
    3: [3, 3],
    5: [6, 6],
    7: [1, 1],
    8: [8, 8],
  };
  const poses = fallbackPoses[current.number] || [1, 1];
  const illustration = book.result.illustrations?.[String(current.number)];
  const hotspots = !failed ? getHotspotsForPage(book, current.number, mode) : [];
  const interaction = getSceneInteraction(book, current, locale, name, "Pip");

  const isAllStarsBook = book.id.includes("festival-all-stars");
  const activeFriendId =
    current.skill_used_by?.[0] ||
    (isAllStarsBook
      ? current.number <= 6
        ? "mimi"
        : current.number <= 12
          ? "nori"
          : current.number <= 18
            ? "bobo"
            : current.number <= 24
              ? "lulu"
              : "tilo"
      : book.result.main_id);

  const activeFriendName =
    {
      mimi: "Thỏ Mimi",
      nori: "Mèo Nori",
      bobo: "Chó Bobo",
      lulu: "Vịt Lulu",
      tilo: "Rùa Tilo",
    }[activeFriendId] || name;

  const effectiveSpeaker = activeSegment?.speaker || spokenSpeakerId;
  const mainSpeaking =
    effectiveSpeaker === activeFriendId ||
    effectiveSpeaker === book.result.main_id ||
    hoppingActor === "main" ||
    hoppingActor === "both";
  const pipSpeaking =
    effectiveSpeaker === "pip" ||
    hoppingActor === "pip" ||
    hoppingActor === "both";
  const isPlayingScene = playing && !suspended && !reduced;

  const baseMainVariant = [1, 2, 8].includes(current.number) ? 2 : 1;
  const mainSpriteVariant = mainSpeaking
    ? animBeat
      ? baseMainVariant
      : baseMainVariant === 1
        ? 2
        : 1
    : baseMainVariant;
  const boboPortraitPose = mainSpeaking
    ? animBeat
      ? poses[0]
      : poses[0] === 8
        ? 2
        : 8
    : poses[0];
  const pipPortraitPose = pipSpeaking
    ? animBeat
      ? poses[1]
      : poses[1] === 8
        ? 2
        : 8
    : poses[1];

  const activeSpriteName =
    activeFriendId === "bobo"
      ? (mode === "bobo-portrait" ? `bobo-${boboPortraitPose}` : `bobo-${boboPortraitPose}`)
      : `${activeFriendId}-${mainSpriteVariant}`;

  function triggerDialogue(starter: "main" | "pip") {
    clearInteractionTimers();
    soundscape.playFriendMotif(starter === "main" ? book.result.main_id : "pip");
    onAwardSpark?.(`chat:${book.id}:${current.number}`);

    if (starter === "main") {
      setMainBubble(interaction.mainFirst.mainLine);
      setPipBubble(null);
      setHoppingActor("main");
      interactionTimers.current.push(
        window.setTimeout(() => {
          soundscape.playHighFiveChime();
          setPipBubble(interaction.mainFirst.pipReply);
          setHoppingActor("both");
        }, 720),
      );
    } else {
      setPipBubble(interaction.pipFirst.pipLine);
      setMainBubble(null);
      setHoppingActor("pip");
      interactionTimers.current.push(
        window.setTimeout(() => {
          soundscape.playHighFiveChime();
          setMainBubble(interaction.pipFirst.mainReply);
          setHoppingActor("both");
        }, 720),
      );
    }

    interactionTimers.current.push(
      window.setTimeout(() => {
        setHoppingActor(null);
      }, 2400),
    );
    interactionTimers.current.push(
      window.setTimeout(() => {
        setMainBubble(null);
        setPipBubble(null);
      }, 6400),
    );
  }

  const stageAtmosphere = !reduced && (
    <>
      <div className="stage-sunbeams" aria-hidden="true" />
      <div className="stage-fireflies" aria-hidden="true">
        <span className="firefly-orb f1" />
        <span className="firefly-orb f2" />
        <span className="firefly-orb f3" />
        <span className="firefly-orb f4" />
      </div>
      <div className="stage-petals" aria-hidden="true">
        <span className="stage-petal p1" />
        <span className="stage-petal p2" />
        <span className="stage-petal p3" />
      </div>
    </>
  );

  const stageSubtitles =
    playing && !suspended && spokenText ? (
      <div className="video-subtitle-bar" aria-live="polite">
        {spokenSpeakerLabel && (
          <span className="video-subtitle-speaker">{spokenSpeakerLabel}</span>
        )}
        <p className="video-subtitle-text">{spokenText}</p>
      </div>
    ) : null;

  return (
    <div
      className="story-artwork"
      data-presentation={registered || mode}
      data-performance={action ? "four-frame" : "context-pose"}
    >
      <div
        className={
          "video-stage-frame " +
          (isPlayingScene ? "stage-playing " : "") +
          (theaterMode ? "theater-stage " : "") +
          (transitioning ? `scene-turning-${transitioning} ` : "")
        }
      >
        <div className="stage-vignette" aria-hidden="true" />
        <div className="stage-page-sweep" aria-hidden="true" />

        {onToggleTheater && !failed && (
          <button
            type="button"
            className="theater-toggle-btn"
            aria-label={
              theaterMode
                ? ui.readerVideoExitTheater
                : ui.readerVideoTheater
            }
            aria-pressed={theaterMode}
            onClick={onToggleTheater}
          >
            {theaterMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>
              {theaterMode
                ? ui.readerVideoExitTheater
                : ui.readerVideoTheater}
            </span>
          </button>
        )}

        {full && !failed ? (
          <div
            className={`story-stage page-${current.number}`}
            role="region"
            aria-label={`${activeFriendName} & Pip (${current.pose}, ${current.expression})`}
            onErrorCapture={() => setFailed(true)}
          >
            <Scenery />
            {stageAtmosphere}
            <span className="scene-shadow bobo-shadow actor-contact-shadow" />
            <span className="scene-shadow pip-shadow actor-contact-shadow" />

            <button
              type="button"
              className={
                "stage-actor-btn scene-bobo " +
                (isPlayingScene ? "actor-video-idle " : "") +
                (mainSpeaking ? "actor-active actor-video-speaking actor-speech-glow " : "") +
                (hoppingActor === "main" || hoppingActor === "both"
                  ? "actor-hopping"
                  : "")
              }
              aria-label={`${activeFriendName} — ${ui.readerTalkTogether}`}
              onClick={() => triggerDialogue("main")}
            >
              {mainBubble && (
                <span className="stage-bubble bubble-main" role="status">
                  <strong>{activeFriendName}</strong>
                  <span>{mainBubble}</span>
                </span>
              )}
              <CharacterSprite
                eager
                name={current.number === 4 ? "bobo-5" : "bobo-support-1"}
              />
            </button>

            <button
              type="button"
              className={
                "stage-actor-btn scene-pip " +
                (isPlayingScene ? "actor-video-idle " : "") +
                (pipSpeaking ? "actor-active actor-video-speaking actor-speech-glow " : "") +
                (hoppingActor === "pip" || hoppingActor === "both"
                  ? "actor-hopping"
                  : "")
              }
              aria-label={`Pip — ${ui.readerTalkTogether}`}
              onClick={() => triggerDialogue("pip")}
            >
              {pipBubble && (
                <span className="stage-bubble bubble-pip" role="status">
                  <strong>Pip</strong>
                  <span>{pipBubble}</span>
                </span>
              )}
              <CharacterSprite
                eager
                name={
                  current.number === 4
                    ? "pip-5"
                    : pipSpeaking && !active
                      ? `pip-action-${animBeat ? 2 : 4}`
                      : `pip-action-${frame + 1}`
                }
              />
            </button>

            {current.number === 4 && (
              <>
                <span className="scene-shadow bell-shadow" />
                <img className="scene-ribbon" src={sprite("ribbon")} alt="" />
                <img className="scene-bell" src={sprite("bell")} alt="" />
              </>
            )}
            {onSelectHotspot &&
              hotspots.map((spot) => {
                const info = spot.labels[locale] || spot.labels.en;
                const isSelected = selectedHotspotId === spot.id;
                return (
                  <button
                    type="button"
                    key={spot.id}
                    className={"scene-hotspot " + (isSelected ? "active" : "")}
                    style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                    aria-label={info.title}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onAwardSpark?.(`spot:${book.id}:${current.number}:${spot.id}`);
                      onSelectHotspot(spot);
                    }}
                  >
                    <span className="hotspot-pulse">
                      <Sparkles size={13} aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            {stageSubtitles}
          </div>
        ) : (mode === "bobo-portrait" || mode === "demo-r3-portrait") && !failed ? (
          <div
            className={
              "portrait-stage enchanted-portrait " +
              (mode === "demo-r3-portrait" ? "demo-pair-stage" : "")
            }
            role="region"
            aria-label={`${activeFriendName} & Pip (${current.pose}, ${current.expression})`}
            onErrorCapture={() => setFailed(true)}
          >
            <Scenery />
            {stageAtmosphere}
            <span className="scene-shadow portrait-shadow-main actor-contact-shadow" />
            <span className="scene-shadow portrait-shadow-pip actor-contact-shadow" />

            <button
              type="button"
              className={
                "stage-actor-btn " +
                (mode === "bobo-portrait" && activeFriendId === "bobo" ? "portrait-bobo " : "portrait-main-demo ") +
                (isPlayingScene ? "actor-video-idle " : "") +
                (mainSpeaking ? "actor-active actor-video-speaking actor-speech-glow " : "") +
                (hoppingActor === "main" || hoppingActor === "both"
                  ? "actor-hopping"
                  : "")
              }
              aria-label={`${activeFriendName} — ${ui.readerTalkTogether}`}
              onClick={() => triggerDialogue("main")}
            >
              {mainBubble && (
                <span className="stage-bubble bubble-main" role="status">
                  <strong>{activeFriendName}</strong>
                  <span>{mainBubble}</span>
                </span>
              )}
              <CharacterSprite
                eager
                name={activeSpriteName}
              />
            </button>

            <button
              type="button"
              className={
                "stage-actor-btn portrait-pip " +
                (isPlayingScene ? "actor-video-idle " : "") +
                (pipSpeaking ? "actor-active actor-video-speaking actor-speech-glow " : "") +
                (hoppingActor === "pip" || hoppingActor === "both"
                  ? "actor-hopping"
                  : "")
              }
              aria-label={`Pip — ${ui.readerTalkTogether}`}
              onClick={() => triggerDialogue("pip")}
            >
              {pipBubble && (
                <span className="stage-bubble bubble-pip" role="status">
                  <strong>Pip</strong>
                  <span>{pipBubble}</span>
                </span>
              )}
              <CharacterSprite eager name={`pip-${pipPortraitPose}`} />
            </button>

            {onSelectHotspot &&
              hotspots.map((spot) => {
                const info = spot.labels[locale] || spot.labels.en;
                const isSelected = selectedHotspotId === spot.id;
                return (
                  <button
                    type="button"
                    key={spot.id}
                    className={"scene-hotspot " + (isSelected ? "active" : "")}
                    style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                    aria-label={info.title}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onAwardSpark?.(`spot:${book.id}:${current.number}:${spot.id}`);
                      onSelectHotspot(spot);
                    }}
                  >
                    <span className="hotspot-pulse">
                      <Sparkles size={13} aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            {stageSubtitles}
          </div>
        ) : (
          <div className="runtime-stage">
            <img
              src={book.files_url + (illustration || book.result.character_file)}
              alt={name}
              onError={(e) => {
                e.currentTarget.hidden = true;
              }}
            />
            <span>{name}</span>
            {stageSubtitles}
          </div>
        )}
      </div>

      <div className="art-caption">
        <span className="art-caption-note">
          {full && !failed
            ? ui.readerSceneCaptionFull
            : illustration && !registered
              ? ui.readerSceneCaptionIllustration
              : mode === "bobo-portrait" || (mode === "demo-r3-portrait" && !failed)
                ? ui.readerSceneCaptionPortrait
                : ui.readerSceneCaptionSingle}
        </span>
        <div className="art-caption-actions">
          {action && !failed && (
            <button
              type="button"
              className="scene-action"
              disabled={reduced || suspended}
              aria-label={active ? ui.readerPipAriaPause : ui.readerPipAriaPlay}
              onClick={() => {
                if (active) {
                  setActive(false);
                  setManual(false);
                } else {
                  setFrame(0);
                  setManual(true);
                  setActive(true);
                }
              }}
            >
              {active ? <Pause size={16} /> : <RotateCcw size={16} />}{" "}
              {reduced
                ? ui.readerPipStatic
                : active
                  ? ui.readerPipPause
                  : ui.readerPipPlay}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
