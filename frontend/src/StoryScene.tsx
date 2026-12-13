import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Pause, RotateCcw, Sparkles } from "lucide-react";
import { getUi } from "./i18n";
import { presentationFor, sceneBackdrop, sprite } from "./presentation";
import {
  getHotspotsForPage,
  getRuntimeInteraction,
  getSceneInteraction,
  resolveSceneMode,
  type HotspotDef,
} from "./scenes";
import { markFeature } from "./discovery";
import { friendMeta } from "./shared";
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

export const AREA_BACKDROP: Record<string, string> = {
  flower_meadow: "flower-meadow",
  windy_hill: "windy-hill",
  leaf_gate: "leaf-gate",
  lotus_pond: "lotus-pond",
  lantern_tree: "firefly-oak",
  old_oak: "firefly-oak",
};

const GARDEN_FRIEND_ART = new Set(["mimi", "nori", "bobo", "lulu", "tilo", "pip"]);

export function Scenery({
  garden = false,
  areaId = "brook_bridge",
}: {
  garden?: boolean;
  areaId?: string;
}) {
  const backdropName =
    !garden && areaId !== "brook_bridge" ? AREA_BACKDROP[areaId] : undefined;

  if (backdropName) {
    return (
      <img
        key={backdropName}
        className={`scene-layer scene-backdrop scene-backdrop-${areaId}`}
        src={sceneBackdrop(backdropName)}
        sizes="100vw"
        alt=""
        onError={(e) => {
          e.stopPropagation();
          e.currentTarget.style.display = "none";
        }}
      />
    );
  }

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
  const [hoppingActor, setHoppingActor] = useState<
    "main" | "pip" | "both" | null
  >(null);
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
    setFailed(false);
    setActive(false);
    setManual(false);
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
      if (mode !== "runtime-artifact") triggerDialogue("main");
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

  const activeMeta = friendMeta(activeFriendId, locale);
  const customName = book.world?.characters.find(
    (actor) => actor.id === activeFriendId,
  )?.locales[locale]?.name;
  const activeFriendName =
    customName ||
    (activeMeta.species
      ? `${activeMeta.species} ${activeMeta.name}`
      : activeMeta.name || name);

  const [transitioning, setTransitioning] = useState<"next" | "prev" | null>(
    null,
  );
  const [areaChanged, setAreaChanged] = useState(false);
  const prevBookRef = useRef(book.id);
  const prevPageRef = useRef(current.number);
  const prevAreaRef = useRef(current.area_id);

  useEffect(() => {
    if (prevBookRef.current !== book.id) {
      prevBookRef.current = book.id;
      prevPageRef.current = current.number;
      prevAreaRef.current = current.area_id;
      setTransitioning(null);
      setAreaChanged(false);
      return;
    }
    if (prevPageRef.current !== current.number) {
      const dir = current.number > prevPageRef.current ? "next" : "prev";
      const changedArea = prevAreaRef.current !== current.area_id;
      const oldArea = prevAreaRef.current;
      prevPageRef.current = current.number;
      prevAreaRef.current = current.area_id;
      setTransitioning(dir);
      setAreaChanged(changedArea);
      if (!reduced && !suspended) {
        soundscape.playSceneTransition(
          oldArea,
          current.area_id,
          activeFriendId,
          false,
        );
      }
      const timer = window.setTimeout(() => {
        setTransitioning(null);
        setAreaChanged(false);
      }, 700);
      return () => window.clearTimeout(timer);
    }
  }, [
    book.id,
    current.number,
    current.area_id,
    activeFriendId,
    reduced,
    suspended,
  ]);

  const fallbackPoses: Record<number, [number, number]> = {
    1: [2, 2],
    2: [8, 1],
    3: [3, 3],
    5: [6, 6],
    7: [1, 1],
    8: [8, 8],
    9: [3, 2],
    10: [6, 8],
    11: [8, 8],
  };
  const poses = fallbackPoses[current.number] || [1, 1];
  const illustration = book.result.illustrations?.[String(current.number)];
  const hotspots = !failed
    ? getHotspotsForPage(book, current.number, mode, current)
    : [];
  const runtimeChat = mode === "runtime-artifact";
  const supportId = book.result.supporting_id || "pip";
  const supportMeta = friendMeta(supportId, locale);
  const supportName =
    book.world?.characters.find((actor) => actor.id === supportId)?.locales[locale]
      ?.name ||
    supportMeta.name ||
    (supportId === "pip" ? "Pip" : supportId);
  const mainChatName =
    book.world?.characters.find((actor) => actor.id === book.result.main_id)
      ?.locales[locale]?.name || name;
  // The generated main character stands in the scenery when its local cut-out passed its checks.
  const mainCutout = book.result.character_cutout_file || null;
  // On the pages the pose sheet was drawn for, the main character takes that story pose.
  const mainPose = book.result.pose_frames?.[String(current.number)] || null;
  // Garden friends (Mimi, Nori, Bobo, Lulu, Tilo, Pip) use their transparent 3D cut-out; other
  // supporting friends use the portrait made for the book, if any.
  const supportPortrait = GARDEN_FRIEND_ART.has(supportId)
    ? sprite(`${supportId}-1`)
    : book.result.supporting_character_file
      ? book.files_url + book.result.supporting_character_file
      : null;
  const interaction = runtimeChat
    ? getRuntimeInteraction(book, current, locale, mainChatName, supportName)
    : getSceneInteraction(
        book,
        current,
        locale,
        activeFriendName,
        "Pip",
        activeFriendId,
      );

  const effectiveSpeaker = activeSegment?.speaker || spokenSpeakerId;
  const mainSpeaking =
    // A generated book's main character is its own animal, not the garden's selected friend.
    (!runtimeChat && effectiveSpeaker === activeFriendId) ||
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
      ? mode === "bobo-portrait"
        ? `bobo-${boboPortraitPose}`
        : `bobo-${boboPortraitPose}`
      : `${activeFriendId}-${mainSpriteVariant}`;

  function triggerDialogue(starter: "main" | "pip") {
    markFeature("talk");
    clearInteractionTimers();
    soundscape.playFriendMotif(
      starter === "main"
        ? runtimeChat
          ? book.result.main_id
          : activeFriendId
        : runtimeChat
          ? supportId
          : "pip",
    );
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

  // Generated books: while the story is read aloud the two friends talk in turn by themselves.
  // The speaker's bubble shows the line being voiced; a friend with no line on this page answers;
  // on a narration-only page the two start their own short chat. Taps still work as before.
  const lastSpeaker = useRef<string | null>(null);
  const chattedPage = useRef<number | null>(null);
  useEffect(() => {
    if (!runtimeChat) return;
    const mainId = book.result.main_id;
    const lines = (id: string) => current.segments.some((s) => s.speaker === id);
    const answer = (finished: string) => {
      const other = finished === mainId ? supportId : mainId;
      if (!lines(other)) {
        interactionTimers.current.push(
          window.setTimeout(() => {
            soundscape.playHighFiveChime();
            if (other === mainId) setMainBubble(interaction.pipFirst.mainReply);
            else setPipBubble(interaction.mainFirst.pipReply);
            setHoppingActor("both");
          }, 250),
        );
      }
      interactionTimers.current.push(
        window.setTimeout(() => setHoppingActor(null), 1800),
        window.setTimeout(() => {
          setMainBubble(null);
          setPipBubble(null);
        }, 5200),
      );
    };
    if (!playing || suspended) {
      // The page ended on a friend's line: the other friend still answers (the reader waits).
      const previous = lastSpeaker.current;
      lastSpeaker.current = null;
      const last = current.segments[current.segments.length - 1];
      if (!suspended && previous && last?.speaker === previous) answer(previous);
      return;
    }
    const speaker =
      effectiveSpeaker === mainId || effectiveSpeaker === supportId
        ? effectiveSpeaker
        : null;
    const previous = lastSpeaker.current;
    lastSpeaker.current = speaker;
    if (!lines(mainId) && !lines(supportId)) {
      if (chattedPage.current === current.number) return;
      chattedPage.current = current.number;
      const timer = window.setTimeout(() => triggerDialogue("main"), 700);
      return () => window.clearTimeout(timer);
    }
    if (speaker && spokenText) {
      clearInteractionTimers();
      if (speaker === mainId) setMainBubble(spokenText);
      else setPipBubble(spokenText);
      setHoppingActor(speaker === mainId ? "main" : "pip");
      return;
    }
    if (!speaker && previous) answer(previous);
  }, [runtimeChat, playing, suspended, effectiveSpeaker, spokenText, current.number]);

  const isNightGlowArea =
    current.area_id === "old_oak" ||
    current.area_id === "lantern_tree" ||
    current.area_id === "lotus_pond";
  const isWindyArea = current.area_id === "windy_hill";
  const isWaterArea =
    current.area_id === "lotus_pond" || current.area_id === "brook_bridge";
  const showEnsembleCast =
    isAllStarsBook && (current.number === 1 || current.number >= 29);
  const ensembleOthers = ["mimi", "nori", "bobo", "lulu", "tilo"].filter(
    (id) => id !== activeFriendId,
  );

  const stageAtmosphere = !reduced && (
    <>
      {current.area_id !== "old_oak" && (
        <div className="stage-sunbeams" aria-hidden="true" />
      )}
      {isWindyArea && <div className="stage-wind-streaks" aria-hidden="true" />}
      {isWaterArea && (
        <div className="stage-water-shimmer" aria-hidden="true" />
      )}
      <div className="stage-fireflies" aria-hidden="true">
        <span className="firefly-orb f1" />
        <span className="firefly-orb f2" />
        <span className="firefly-orb f3" />
        <span className="firefly-orb f4" />
        {isNightGlowArea && (
          <>
            <span className="firefly-orb f5" />
            <span className="firefly-orb f6" />
          </>
        )}
      </div>
      {!isNightGlowArea && (
        <div className="stage-petals" aria-hidden="true">
          <span className="stage-petal p1" />
          <span className="stage-petal p2" />
          <span className="stage-petal p3" />
        </div>
      )}
    </>
  );

  const bubbleShowsLine =
    runtimeChat &&
    (effectiveSpeaker === book.result.main_id || effectiveSpeaker === supportId);
  const stageSubtitles =
    playing && !suspended && spokenText && !bubbleShowsLine ? (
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
          `scene-area-${current.area_id} ` +
          (isPlayingScene ? "stage-playing " : "") +
          (theaterMode ? "theater-stage " : "") +
          (areaChanged ? "scene-area-changed " : "") +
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
              theaterMode ? ui.readerVideoExitTheater : ui.readerVideoTheater
            }
            aria-pressed={theaterMode}
            onClick={onToggleTheater}
          >
            {theaterMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>
              {theaterMode ? ui.readerVideoExitTheater : ui.readerVideoTheater}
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
            <Scenery areaId={current.area_id} />
            {stageAtmosphere}
            <span className="scene-shadow bobo-shadow actor-contact-shadow" />
            <span className="scene-shadow pip-shadow actor-contact-shadow" />

            <button
              type="button"
              className={
                "stage-actor-btn scene-bobo " +
                (isPlayingScene ? "actor-video-idle " : "") +
                (mainSpeaking
                  ? "actor-active actor-video-speaking actor-speech-glow "
                  : "") +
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
                (pipSpeaking
                  ? "actor-active actor-video-speaking actor-speech-glow "
                  : "") +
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
                    style={{
                      left: `${spot.xPercent}%`,
                      top: `${spot.yPercent}%`,
                    }}
                    aria-label={info.title}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onAwardSpark?.(
                        `spot:${book.id}:${current.number}:${spot.id}`,
                      );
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
        ) : (mode === "bobo-portrait" || mode === "demo-r3-portrait") &&
          !failed ? (
          <div
            className={
              "portrait-stage enchanted-portrait " +
              (mode === "demo-r3-portrait" ? "demo-pair-stage" : "")
            }
            role="region"
            aria-label={`${activeFriendName} & Pip (${current.pose}, ${current.expression})`}
            onErrorCapture={() => setFailed(true)}
          >
            <Scenery areaId={current.area_id} />
            {stageAtmosphere}
            {showEnsembleCast && (
              <div className="ensemble-friends" aria-hidden="true">
                {ensembleOthers.map((fid) => (
                  <CharacterSprite
                    key={fid}
                    className={`ensemble-cameo ensemble-${fid}`}
                    name={fid === "bobo" ? "bobo-8" : `${fid}-2`}
                  />
                ))}
              </div>
            )}
            <span className="scene-shadow portrait-shadow-main actor-contact-shadow" />
            <span className="scene-shadow portrait-shadow-pip actor-contact-shadow" />

            <button
              type="button"
              className={
                "stage-actor-btn " +
                (mode === "bobo-portrait" && activeFriendId === "bobo"
                  ? "portrait-bobo "
                  : "portrait-main-demo ") +
                (isPlayingScene ? "actor-video-idle " : "") +
                (mainSpeaking
                  ? "actor-active actor-video-speaking actor-speech-glow "
                  : "") +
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
              <CharacterSprite eager name={activeSpriteName} />
            </button>

            <button
              type="button"
              className={
                "stage-actor-btn portrait-pip " +
                (isPlayingScene ? "actor-video-idle " : "") +
                (pipSpeaking
                  ? "actor-active actor-video-speaking actor-speech-glow "
                  : "") +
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
                    style={{
                      left: `${spot.xPercent}%`,
                      top: `${spot.yPercent}%`,
                    }}
                    aria-label={info.title}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onAwardSpark?.(
                        `spot:${book.id}:${current.number}:${spot.id}`,
                      );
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
          <div
            key={`${book.id}:${current.number}`}
            className={`runtime-stage ${illustration ? "runtime-scene" : ""}`}
            data-scene-page={current.number}
          >
            {illustration ? (
              <img
                src={book.files_url + illustration}
                alt={name}
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
            ) : (
              <>
                <Scenery areaId={current.area_id} />
                {stageAtmosphere}
              </>
            )}
            <div
              className={
                "runtime-chat " +
                (illustration
                  ? "runtime-chat-scene"
                  : mainCutout && supportPortrait && GARDEN_FRIEND_ART.has(supportId)
                    ? "runtime-chat-duo runtime-chat-free"
                    : "runtime-chat-duo")
              }
            >
              <button
                type="button"
                className={
                  "stage-actor-btn runtime-friend runtime-friend-main " +
                  (mainSpeaking ? "actor-active actor-speech-glow " : "") +
                  (hoppingActor === "main" || hoppingActor === "both"
                    ? "actor-hopping"
                    : "")
                }
                aria-label={`${mainChatName} — ${ui.readerTalkTogether}`}
                onClick={() => triggerDialogue("main")}
              >
                {mainBubble && (
                  <span className="stage-bubble bubble-main" role="status">
                    <strong>{mainChatName}</strong>
                    <span>{mainBubble}</span>
                  </span>
                )}
                <img
                  src={
                    book.files_url +
                    (!illustration && mainPose
                      ? mainPose
                      : !illustration && mainCutout
                        ? mainCutout
                        : book.result.character_file)
                  }
                  alt=""
                  draggable={false}
                />
                <span className="runtime-friend-name">{mainChatName}</span>
              </button>
              <button
                type="button"
                className={
                  "stage-actor-btn runtime-friend runtime-friend-support " +
                  (supportPortrait ? "" : "runtime-friend-noart ") +
                  (effectiveSpeaker === supportId
                    ? "actor-active actor-speech-glow "
                    : "") +
                  (hoppingActor === "pip" || hoppingActor === "both"
                    ? "actor-hopping"
                    : "")
                }
                aria-label={`${supportName} — ${ui.readerTalkTogether}`}
                onClick={() => triggerDialogue("pip")}
              >
                {pipBubble && (
                  <span className="stage-bubble bubble-pip" role="status">
                    <strong>{supportName}</strong>
                    <span>{pipBubble}</span>
                  </span>
                )}
                {supportPortrait ? (
                  <img src={supportPortrait} alt="" draggable={false} />
                ) : (
                  <span className="runtime-friend-initial" aria-hidden="true">
                    {supportName.slice(0, 1)}
                  </span>
                )}
                <span className="runtime-friend-name">{supportName}</span>
              </button>
            </div>
            {stageSubtitles}
          </div>
        )}
      </div>

      {current.number === 1 && book.result.character_painted_file && (
        <figure className="how-drawn" aria-label={ui.readerHowDrawn}>
          <figcaption>{ui.readerHowDrawn}</figcaption>
          <ol>
            {[
              "input.jpg",
              book.result.character_painted_file,
              book.result.character_file,
            ].map((file, step) => (
              <li key={file}>
                <img src={book.files_url + file} alt="" draggable={false} />
                <span>{ui.readerHowDrawnSteps[step]}</span>
              </li>
            ))}
          </ol>
        </figure>
      )}
      <div className="art-caption">
        <span className="art-caption-note">
          {full && !failed
            ? ui.readerSceneCaptionFull
            : illustration && !registered
              ? ui.readerSceneCaptionIllustration
              : mode === "bobo-portrait" ||
                  mode === "runtime-artifact" ||
                  (mode === "demo-r3-portrait" && !failed)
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
