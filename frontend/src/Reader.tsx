import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Lightbulb,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Trees,
  Volume2,
} from "lucide-react";
import { FRIEND_GREETINGS, getUi } from "./i18n";
import {
  activePerformanceSegment,
  validatePerformanceManifest,
} from "./performance";
import { resolveSceneMode, type HotspotDef } from "./scenes";
import { FRIENDS, LANGUAGES, save, stored } from "./shared";
import { soundscape } from "./soundscape";
import StoryScene from "./StoryScene";
import type {
  Book,
  LocaleCode,
  PerformanceManifest,
  StorySegment,
  World,
} from "./types";
import {
  getLanguageVoiceProfile,
  pickSpecializedBrowserVoice,
} from "./voiceProfiles";

function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function Reader({
  book,
  world,
  locale,
  onExit,
  onComplete,
  onError,
  characterVoice = true,
  ambienceOn = false,
  bedtime = false,
  onToggleAmbience,
  onPageSaved,
  onAwardSpark,
  initialPage = 0,
  suspended = false,
}: {
  book: Book;
  world: World | null;
  locale: string;
  onExit: () => void;
  onComplete: () => void;
  onError: (message: string) => void;
  characterVoice?: boolean;
  ambienceOn?: boolean;
  bedtime?: boolean;
  onToggleAmbience?: () => void;
  onToggleBedtime?: () => void;
  onPageSaved?: (bookId: string, pageIndex: number) => void;
  onAwardSpark?: (sparkId: string) => void;
  initialPage?: number;
  suspended?: boolean;
}) {
  const ui = getUi(locale);
  const runtimeBook = resolveSceneMode(book, 1) === "runtime-artifact";
  const audioLabels = (
    {
      vi: ["Nghe truyện", "Tạm dừng", "Chạm nút để nghe câu chuyện."],
      en: ["Listen to the story", "Pause", "Tap to listen to your story."],
      "fr-FR": [
        "Écouter le conte",
        "Pause",
        "Appuie pour écouter ton histoire.",
      ],
      "es-ES": [
        "Escuchar el cuento",
        "Pausar",
        "Toca para escuchar tu cuento.",
      ],
    } as Record<string, string[]>
  )[locale] || [ui.readerPlay, ui.readerPause, ui.readerListenHint];
  const playLabel = runtimeBook ? audioLabels[0] : ui.readerVideoWatchBtn;
  const pauseLabel = runtimeBook ? audioLabels[1] : ui.readerPause;
  const [page, setPage] = useState(() => {
    const initialStory =
      book.stories[locale] || book.stories.vi || Object.values(book.stories)[0];
    const maxPage = Math.max(0, (initialStory?.pages.length || 8) - 1);
    return Math.max(0, Math.min(maxPage, initialPage || 0));
  });
  const [playing, setPlaying] = useState(false);
  const [word, setWord] = useState(-1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [auto, setAuto] = useState(true);
  const [highlightWords, setHighlightWords] = useState(() =>
    stored("firefly-highlight-words", true),
  );
  const [playbackRate, setPlaybackRate] = useState<number>(() =>
    stored("firefly-playback-rate", 1.0),
  );
  const [sleepStopAfterBook, setSleepStopAfterBook] = useState(bedtime);
  const [loading, setLoading] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [guide, setGuide] = useState(!stored("firefly-listened", false));
  const [performanceCue, setPerformanceCue] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState<HotspotDef | null>(null);
  const [learnTab, setLearnTab] = useState<"vocab" | "reflect" | null>(null);
  const [reflectedPages, setReflectedPages] = useState<number[]>([]);
  const [spokenSegmentId, setSpokenSegmentId] = useState<string | null>(null);
  const [spokenSpeakerId, setSpokenSpeakerId] = useState<string | null>(null);
  const [theaterMode, setTheaterMode] = useState(false);

  const audio = useRef<HTMLAudioElement>(null);
  const segmentAudio = useRef<HTMLAudioElement | null>(null);
  const pendingPlay = useRef(false);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const synthTick = useRef<number | null>(null);
  const boundarySeen = useRef(false);
  const attempt = useRef(0);
  const blocked = useRef(suspended);
  blocked.current = suspended;

  const storyLocale = book.stories[locale]
    ? locale
    : book.stories.vi
      ? "vi"
      : Object.keys(book.stories)[0];
  const story = book.stories[storyLocale];
  const current = story.pages[page];
  const langProfile = getLanguageVoiceProfile(storyLocale);

  // Play only recordings whose manifest text matches the displayed page.
  const activeCollection = characterVoice
    ? book.character_audio || book.audio
    : book.audio;
  const isEspeakFixture = activeCollection?.provider === "espeak_fixture";
  const rawClip = activeCollection?.pages.find(
    (c) => c.language === storyLocale && c.page === page + 1,
  );
  const normalizePageText = (value: string) =>
    value.trim().replace(/\s+/g, " ");
  const pageText = current.segments.map((segment) => segment.text).join(" ");
  const clip =
    rawClip?.file &&
    rawClip.text &&
    normalizePageText(rawClip.text) === normalizePageText(pageText)
      ? rawClip
      : undefined;

  const hasRecordedWords = Boolean(clip?.words && clip.words.length > 0);
  const friend = FRIENDS.find((f) => f.id === story.main_id) || FRIENDS[0];
  const file = (path: string) => book.files_url + path;
  const area = (id: string) =>
    world?.areas.find((a) => a.id === id)?.locales[storyLocale]?.name ||
    id.replaceAll("_", " ");

  const charDisplayName =
    world?.characters.find((c) => c.id === story.main_id)?.locales[storyLocale]
      ?.name || friend.name;

  // Warm up native browser voice list immediately
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const warm = () => {
      window.speechSynthesis.getVoices();
    };
    warm();
    window.speechSynthesis.addEventListener("voiceschanged", warm);
    return () =>
      window.speechSynthesis.removeEventListener("voiceschanged", warm);
  }, []);

  // Build unified segment timeline (for both cinema scrubber & multi-segment speech)
  const segmentTimeline = useMemo(() => {
    let elapsed = 0;
    let wordOffset = 0;
    return current.segments.map((seg) => {
      const words = seg.text.trim().split(/\s+/).filter(Boolean);
      const estDuration = Math.max(2.2, seg.text.length / (13 * playbackRate));
      const row = {
        ...seg,
        words,
        wordStartIdx: wordOffset,
        wordCount: words.length,
        startSec: elapsed,
        endSec: elapsed + estDuration,
        estDuration,
      };
      elapsed += estDuration;
      wordOffset += words.length;
      return row;
    });
  }, [current.segments, playbackRate]);

  const synthTotalDuration = segmentTimeline.length
    ? segmentTimeline[segmentTimeline.length - 1].endSec
    : 1;

  const validatedPerformance: PerformanceManifest | null = useMemo(() => {
    if (!book.performance || isEspeakFixture) return null;
    const list = Array.isArray(book.performance)
      ? book.performance
      : [book.performance];
    for (const item of list) {
      const checked = validatePerformanceManifest(
        item,
        book.id,
        storyLocale,
        current.number,
        clip?.file,
      );
      if (checked) return checked;
    }
    return null;
  }, [
    book.performance,
    book.id,
    storyLocale,
    current.number,
    clip?.file,
    isEspeakFixture,
  ]);

  const activeSeg = activePerformanceSegment(
    validatedPerformance,
    currentTime,
    playing,
  );

  function getSpeakerDisplayName(speakerId: string | null | undefined) {
    if (!speakerId) return null;
    if (speakerId === "pip") return "Pip";
    if (speakerId === story.main_id) return charDisplayName;
    if (speakerId === "narrator") {
      return (
        {
          vi: "Người kể chuyện",
          en: "Narrator",
          "fr-FR": "Narrateur",
          "es-ES": "Narrador",
        }[storyLocale] || "Narrator"
      );
    }
    return (
      world?.characters.find((c) => c.id === speakerId)?.locales[storyLocale]
        ?.name || speakerId
    );
  }

  // Current spoken sentence for the animated video subtitle bar
  const liveSubtitleSegment = useMemo(() => {
    if (!playing || suspended) return null;
    if (spokenSegmentId) {
      return current.segments.find((s) => s.id === spokenSegmentId) || null;
    }
    if (activeSeg) {
      return (
        current.segments.find((s) => s.id === activeSeg.segment_id) ||
        current.segments[0] ||
        null
      );
    }
    if (clip?.words.length && word >= 0) {
      const measured = segmentTimeline.findIndex(
        (segment) =>
          word >= segment.wordStartIdx &&
          word < segment.wordStartIdx + segment.wordCount,
      );
      return current.segments[measured] || null;
    }
    return current.segments[0] || null;
  }, [
    playing,
    suspended,
    spokenSegmentId,
    activeSeg,
    current.segments,
    clip?.file,
    currentTime,
    duration,
    segmentTimeline,
    word,
  ]);

  const chapters = useMemo(() => {
    if (story.pages.length <= 8) return [];
    const groups: { title: string; startPage: number; endPage: number }[] = [];
    story.pages.forEach((p, idx) => {
      const partKey = p.part || `chapter_${Math.floor(idx / 6) + 1}`;
      const title =
        ui.readerParts[partKey] ||
        (partKey.startsWith("chapter_")
          ? `Chương ${partKey.split("_")[1]}`
          : partKey);
      const existing = groups.find((g) => g.title === title);
      if (!existing) {
        groups.push({
          title,
          startPage: idx,
          endPage: idx,
        });
      } else {
        existing.endPage = idx;
      }
    });
    return groups;
  }, [story.pages, ui.readerParts]);

  // Source-grounded multilingual vocabulary rows from canonical world & loaded story
  const vocabItems = useMemo(() => {
    const items: { label: string; values: Record<string, string> }[] = [];
    const activeMainId =
      (book.id.includes("festival-all-stars") && current.skill_used_by?.[0]) ||
      story.main_id;
    const mainChar = world?.characters.find((c) => c.id === activeMainId);
    const supportChar = world?.characters.find(
      (c) => c.id === story.supporting_id,
    );
    const areaObj = world?.areas.find((a) => a.id === current.area_id);
    if (mainChar) {
      items.push({
        label: ui.readerParts.beginning,
        values: {
          vi: `${mainChar.locales.vi?.name || ""} — “${mainChar.locales.vi?.slogan || ""}”`,
          en: `${mainChar.locales.en?.name || ""} — “${mainChar.locales.en?.slogan || ""}”`,
          "fr-FR": `${mainChar.locales["fr-FR"]?.name || ""} — « ${mainChar.locales["fr-FR"]?.slogan || ""} »`,
          "es-ES": `${mainChar.locales["es-ES"]?.name || ""} — “${mainChar.locales["es-ES"]?.slogan || ""}”`,
        },
      });
    }
    if (supportChar && current.skill_used_by?.includes(supportChar.id)) {
      items.push({
        label: supportChar.given_name,
        values: {
          vi: `${supportChar.locales.vi?.name || ""} — “${supportChar.locales.vi?.slogan || ""}”`,
          en: `${supportChar.locales.en?.name || ""} — “${supportChar.locales.en?.slogan || ""}”`,
          "fr-FR": `${supportChar.locales["fr-FR"]?.name || ""} — « ${supportChar.locales["fr-FR"]?.slogan || ""} »`,
          "es-ES": `${supportChar.locales["es-ES"]?.name || ""} — “${supportChar.locales["es-ES"]?.slogan || ""}”`,
        },
      });
    }
    if (areaObj) {
      items.push({
        label: areaObj.locales[storyLocale]?.name || current.area_id,
        values: {
          vi: areaObj.locales.vi?.name || "",
          en: areaObj.locales.en?.name || "",
          "fr-FR": areaObj.locales["fr-FR"]?.name || "",
          "es-ES": areaObj.locales["es-ES"]?.name || "",
        },
      });
    }
    return items;
  }, [
    book.id,
    world,
    story.main_id,
    story.supporting_id,
    current.area_id,
    current.skill_used_by,
    storyLocale,
    ui.readerParts.beginning,
  ]);

  const reflectionPrompt = useMemo(() => {
    const isChapter = current.part.startsWith("chapter_");
    const chOffset = isChapter ? ((current.number - 1) % 6) + 1 : 0;
    const isProblemBeat =
      current.part === "problem" ||
      (isChapter && (chOffset === 2 || chOffset === 3));
    const isSolutionBeat =
      current.part === "solution" ||
      (isChapter && (chOffset === 4 || chOffset === 5));
    if (!isProblemBeat && !isSolutionBeat) return null;
    const actor = current.skill_used_by?.[0]
      ? world?.characters.find((c) => c.id === current.skill_used_by?.[0])
      : world?.characters.find((c) => c.id === story.main_id);
    const actorName =
      actor?.locales[storyLocale]?.name || actor?.given_name || friend.name;
    if (storyLocale === "vi") {
      return isProblemBeat
        ? `Theo bé, ${actorName} và bạn có thể làm gì khi gặp trở ngại ở ${area(current.area_id)}?`
        : `Kỹ năng nào đã giúp hai bạn nhỏ giải quyết khó khăn ở cảnh này nhỉ?`;
    }
    if (storyLocale === "fr-FR") {
      return isProblemBeat
        ? `À ton avis, comment ${actorName} et son ami peuvent-ils résoudre ce petit souci ?`
        : `Quel talent a aidé nos deux amis sur cette scène ?`;
    }
    if (storyLocale === "es-ES") {
      return isProblemBeat
        ? `¿Qué crees que pueden hacer ${actorName} y su amigo aquí?`
        : `¿Qué habilidad ayudó a los dos amigos en esta escena?`;
    }
    return isProblemBeat
      ? `What gentle idea do you think ${actorName} and their friend might try next?`
      : `How did ${actorName}’s special gift help in this scene?`;
  }, [
    current.part,
    current.number,
    current.skill_used_by,
    current.area_id,
    storyLocale,
    world,
    story.main_id,
    friend.name,
  ]);

  useEffect(() => {
    soundscape.setAreaAmbience(current.area_id);
  }, [current.area_id]);

  useEffect(() => {
    soundscape.setNarrationDucking(playing);
    return () => soundscape.setNarrationDucking(false);
  }, [playing]);

  useEffect(() => {
    if (audio.current) {
      audio.current.playbackRate = playbackRate;
    }
    if (segmentAudio.current) {
      segmentAudio.current.playbackRate = playbackRate;
    }
    save("firefly-playback-rate", playbackRate);
  }, [playbackRate, clip?.file]);

  useEffect(() => {
    save("firefly-highlight-words", highlightWords);
  }, [highlightWords]);

  // The browser's timeupdate event fires only about four times a second, which lags or skips short
  // words. While a page recording plays, follow the measured word timings on every animation frame.
  useEffect(() => {
    const words = clip?.words;
    if (!playing || !words?.length) return;
    let frame = 0;
    const tick = () => {
      const t = audio.current?.currentTime ?? 0;
      const spoken = words.find((w) => w.start <= t && t < w.end)?.index ?? -1;
      setWord((prev) => (prev === spoken ? prev : spoken));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, clip?.file, clip?.words]);

  useEffect(() => {
    onPageSaved?.(book.id, page);
    setActiveHotspot(null);
  }, [book.id, page]);

  function clearSynthTimer() {
    if (synthTick.current !== null) {
      window.clearInterval(synthTick.current);
      synthTick.current = null;
    }
  }

  function clearSegmentAudio() {
    if (segmentAudio.current) {
      segmentAudio.current.onended = null;
      segmentAudio.current.ontimeupdate = null;
      segmentAudio.current.onloadedmetadata = null;
      segmentAudio.current.onerror = null;
      segmentAudio.current.pause();
      segmentAudio.current = null;
    }
  }

  function stop() {
    attempt.current += 1;
    clearSynthTimer();
    clearSegmentAudio();
    audio.current?.pause();
    if (utterance.current) {
      utterance.current.onend = null;
      utterance.current.onboundary = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlaying(false);
    setLoading(false);
    setSpokenSegmentId(null);
    setSpokenSpeakerId(null);
    setWord(-1);
    pendingPlay.current = false;
  }

  function ended() {
    if (blocked.current) return;
    clearSynthTimer();
    clearSegmentAudio();
    setPlaying(false);
    setWord(-1);
    setSpokenSegmentId(null);
    setSpokenSpeakerId(null);
    if (auto && page < story.pages.length - 1) {
      // On a generated book's stage, a page that ends on one friend's line gets the other
      // friend's answer bubble before the page turns.
      const friends = [story.main_id, book.result.supporting_id];
      const last = current.segments[current.segments.length - 1];
      const answering =
        resolveSceneMode(book, current.number) === "runtime-artifact" &&
        friends.includes(last?.speaker) &&
        !current.segments.some(
          (s) => s.speaker !== last.speaker && friends.includes(s.speaker),
        );
      const turn = () => {
        pendingPlay.current = true;
        soundscape.playPageTurn();
        setPage((p) => p + 1);
      };
      if (!answering) turn();
      else {
        const request = attempt.current;
        window.setTimeout(() => {
          if (attempt.current === request && !blocked.current) turn();
        }, 2400);
      }
    } else if (page === story.pages.length - 1) {
      if (sleepStopAfterBook && ambienceOn) {
        onToggleAmbience?.();
      }
      soundscape.playBloomChime();
      onComplete();
    }
  }

  function speakBrowserUtterance(
    segments: StorySegment[],
    idx: number,
    request: number,
  ) {
    if (attempt.current !== request || blocked.current) return;
    const seg = segments[idx];
    const meta = segmentTimeline[idx];
    if (!("speechSynthesis" in window)) {
      onError(ui.readerNoSpeech);
      setPlaying(false);
      return;
    }
    const safeLocale = (
      storyLocale in FRIEND_GREETINGS.mimi ? storyLocale : "vi"
    ) as LocaleCode;
    const u = new SpeechSynthesisUtterance(seg.text);
    u.lang = langProfile.bcp47;
    const voice = pickSpecializedBrowserVoice(storyLocale, seg.speaker);
    if (voice) u.voice = voice;

    if (seg.speaker === "pip") {
      u.pitch = 1.24;
      u.rate = Math.min(1.2, playbackRate * 1.04);
    } else if (seg.speaker === story.main_id) {
      u.pitch = FRIEND_GREETINGS[story.main_id]?.[safeLocale]?.pitch || 1.08;
      u.rate = playbackRate;
    } else {
      u.pitch = 1.0;
      u.rate = playbackRate;
    }

    boundarySeen.current = false;
    const segStartedAt = performance.now();

    u.onboundary = (event) => {
      if (attempt.current !== request || blocked.current || !meta) return;
      if (typeof event.charIndex === "number" && meta.words.length > 0) {
        boundarySeen.current = true;
        const prefix = seg.text.slice(0, event.charIndex).trim();
        const wordIdxOffset = prefix ? prefix.split(/\s+/).length : 0;
        const clamped = Math.min(
          meta.wordCount - 1,
          Math.max(0, wordIdxOffset),
        );
        setWord(meta.wordStartIdx + clamped);
      }
    };

    synthTick.current = window.setInterval(() => {
      if (attempt.current !== request || blocked.current || !meta) return;
      const elapsedSec = (performance.now() - segStartedAt) / 1000;
      // Elapsed browser playback is UI feedback, never word timing evidence.
      setCurrentTime((meta?.startSec || 0) + elapsedSec);
    }, 90);

    u.onend = () => {
      clearSynthTimer();
      if (attempt.current === request && !blocked.current) {
        void speakSegmentQueue(segments, idx + 1, request);
      }
    };
    u.onerror = () => {
      clearSynthTimer();
      if (attempt.current === request) {
        setPlaying(false);
        setSpokenSegmentId(null);
        setSpokenSpeakerId(null);
      }
    };
    utterance.current = u;
    window.speechSynthesis.speak(u);
  }

  async function speakSegmentQueue(
    segments: StorySegment[],
    idx: number,
    request: number,
  ) {
    if (attempt.current !== request || blocked.current) return;
    clearSynthTimer();
    clearSegmentAudio();
    if (idx >= segments.length) {
      setCurrentTime(synthTotalDuration);
      ended();
      return;
    }
    const seg = segments[idx];
    const meta = segmentTimeline[idx];
    setSpokenSegmentId(seg.id);
    setSpokenSpeakerId(seg.speaker);
    if (meta) {
      setCurrentTime(meta.startSec);
      setWord(-1);
    }

    // Missing FR/ES recordings may use the device voice. Paid synthesis belongs
    // to the explicit generation job or adult studio, never a reader prefetch.
    setLoading(false);
    setPlaying(true);
    speakBrowserUtterance(segments, idx, request);
  }

  function play(force = false, reload = false, startSegmentIdx = 0) {
    if (blocked.current) return;
    setGuide(false);
    save("firefly-listened", true);
    if ((playing || loading) && !force) {
      stop();
      return;
    }
    const request = ++attempt.current;
    if (clip?.file) {
      const element = audio.current;
      if (!element) return;
      if (reload || element.error) element.load();
      element.playbackRate = playbackRate;
      if (startSegmentIdx > 0 && segmentTimeline[startSegmentIdx]) {
        const ratio =
          segmentTimeline[startSegmentIdx].startSec /
          Math.max(1, synthTotalDuration);
        if (element.duration > 0) {
          element.currentTime = ratio * element.duration;
        }
      }
      setMediaError("");
      setLoading(true);
      void element
        .play()
        .then(() => {
          if (attempt.current !== request || blocked.current) return;
          setLoading(false);
          setPlaying(true);
        })
        .catch((error: DOMException) => {
          if (attempt.current !== request || blocked.current) return;
          setPlaying(false);
          setLoading(false);
          if (error.name !== "AbortError")
            setMediaError(
              error.name === "NotAllowedError"
                ? ui.readerAudioWait
                : ui.readerAudioError,
            );
        });
    } else {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setPlaying(true);
      setPerformanceCue((c) => c + 1);
      void speakSegmentQueue(current.segments, startSegmentIdx, request);
    }
  }

  useEffect(() => {
    const element = audio.current;
    attempt.current += 1;
    clearSynthTimer();
    element?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    window.scrollTo({ top: 0, behavior: "instant" });
    setPlaying(false);
    setWord(-1);
    setSpokenSegmentId(null);
    setSpokenSpeakerId(null);
    setCurrentTime(0);
    setDuration(clip?.duration || synthTotalDuration);
    setMediaError("");
    setLoading(false);
    if (pendingPlay.current) {
      pendingPlay.current = false;
      const t = setTimeout(() => {
        if (!blocked.current) play(true);
      }, 120);
      return () => {
        clearTimeout(t);
        clearSynthTimer();
        attempt.current += 1;
        element?.pause();
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      };
    }
    return () => {
      clearSynthTimer();
      attempt.current += 1;
      element?.pause();
      if (utterance.current) {
        utterance.current.onend = null;
        utterance.current.onboundary = null;
      }
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [book.id, page, storyLocale, characterVoice]);

  useEffect(() => {
    if (suspended) stop();
  }, [suspended]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        document.querySelector('[role="dialog"]') ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.key === "ArrowRight" && page < story.pages.length - 1) {
        stop();
        soundscape.playPageTurn();
        setPage((p) => p + 1);
      }
      if (e.key === "ArrowLeft" && page > 0) {
        stop();
        soundscape.playPageTurn();
        setPage((p) => p - 1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [page, story.pages.length]);

  let index = 0;
  const activeTimelineDuration = clip?.file
    ? duration || clip.duration || 1
    : synthTotalDuration;

  return (
    <main
      className={
        "reader-page " +
        (bedtime ? "bedtime-reader " : "") +
        (theaterMode ? "theater-mode" : "")
      }
    >
      <div className="reader-topline">
        <button
          type="button"
          className="text-button"
          onClick={() => {
            stop();
            onExit();
          }}
        >
          <ArrowLeft size={18} />
          {ui.readerBack}
        </button>
        <span lang={storyLocale}>
          <BookOpen size={15} />
          {story.title}
        </span>
        <div className="reader-top-actions"></div>
      </div>

      <div className="book-layout">
        <div className="picture-page integrated-picture">
          <StoryScene
            key={book.id + ":" + storyLocale}
            book={book}
            current={current}
            playing={playing}
            cue={performanceCue}
            suspended={suspended}
            locale={storyLocale}
            activeSegment={activeSeg}
            spokenSpeakerId={
              spokenSpeakerId || (playing ? liveSubtitleSegment?.speaker : null) || null
            }
            spokenText={liveSubtitleSegment?.text || null}
            spokenSpeakerLabel={getSpeakerDisplayName(
              liveSubtitleSegment?.speaker || activeSeg?.speaker,
            )}
            theaterMode={theaterMode}
            onToggleTheater={() => setTheaterMode((v) => !v)}
            selectedHotspotId={activeHotspot?.id || null}
            onAwardSpark={onAwardSpark}
            onSelectHotspot={(spot) =>
              setActiveHotspot((prev) => (prev?.id === spot.id ? null : spot))
            }
            name={charDisplayName}
          />
          {activeHotspot && (
            <div className="hotspot-callout" role="status">
              <Sparkles size={16} />
              <div>
                <strong>
                  {
                    (
                      activeHotspot.labels[storyLocale] ||
                      activeHotspot.labels.en
                    ).title
                  }
                </strong>
                <p>
                  {
                    (
                      activeHotspot.labels[storyLocale] ||
                      activeHotspot.labels.en
                    ).detail
                  }
                </p>
              </div>
            </div>
          )}
          <div className="location-label" lang={storyLocale}>
            <MapPin size={16} />
            {area(current.area_id)}
          </div>
          <p className="tap-friends-guide">{ui.readerTapFriendHint}</p>
        </div>

        <div className="text-page">
          <h1 lang={storyLocale}>
            {page === 0 ? story.title : area(current.area_id)}
          </h1>
          <div className="page-heading">
            <span className="chapter-label">
              {ui.readerParts[current.part] || current.part}
            </span>
            <span className="page-counter">
              {page + 1}
              <small> / {story.pages.length}</small>
            </span>
          </div>
          <div className="story-prose" lang={storyLocale}>
            {current.segments.map((segment, segIdx) => {
              const isSegActive =
                activeSeg?.segment_id === segment.id ||
                spokenSegmentId === segment.id;
              return (
                <p
                  className={
                    "prose-segment " +
                    (segment.speaker === "narrator" ? "" : "dialogue ") +
                    (isSegActive ? "active-segment" : "")
                  }
                  key={segment.id}
                  data-segment-id={segment.id}
                  onClick={() => {
                    stop();
                    play(true, false, segIdx);
                  }}
                >
                  {segment.text.split(/\s+/).map((text) => {
                    const n = index++;
                    const activeWord =
                      highlightWords &&
                      (hasRecordedWords || playing) &&
                      word === n;
                    return (
                      <span
                        className={"read-word " + (activeWord ? "active" : "")}
                        key={n}
                      >
                        {text}{" "}
                      </span>
                    );
                  })}
                </p>
              );
            })}
          </div>
        </div>
      </div>

      {mediaError && (
        <div className="audio-recovery" role="alert">
          <p>{mediaError}</p>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              stop();
              play(true, true);
            }}
          >
            {ui.readerReloadAudio}
          </button>
        </div>
      )}

      <div className="audio-scrubber-bar">
        <span className="scrubber-time">{formatTime(currentTime)}</span>
        <input
          type="range"
          className="audio-scrubber"
          min={0}
          max={Math.max(activeTimelineDuration, 0.1)}
          step={0.05}
          value={Math.min(currentTime, activeTimelineDuration)}
          aria-label={playLabel}
          onChange={(e) => {
            const nextTime = Number(e.target.value);
            setCurrentTime(nextTime);
            if (clip?.file && audio.current) {
              audio.current.currentTime = nextTime;
            } else {
              const targetIdx = segmentTimeline.findIndex(
                (s) => nextTime >= s.startSec && nextTime <= s.endSec,
              );
              const segIdx = targetIdx >= 0 ? targetIdx : 0;
              stop();
              play(true, false, segIdx);
            }
          }}
        />
        <span className="scrubber-time">
          {formatTime(activeTimelineDuration)}
        </span>
      </div>

      <div className="reader-controls" aria-label={playLabel}>
        <button
          type="button"
          className="page-arrow"
          disabled={page === 0}
          aria-label={ui.readerPrev}
          onClick={() => {
            stop();
            soundscape.playPageTurn();
            setPage((p) => p - 1);
          }}
        >
          <ChevronLeft size={25} />
        </button>
        <div className="listen-controls">
          {guide && (
            <div className="listen-hint">
              <Volume2 size={16} />
              {runtimeBook ? audioLabels[2] : ui.readerListenHint}
            </div>
          )}
          <button
            type="button"
            className={
              "button primary listen-button " + (guide ? "guided" : "")
            }
            aria-label={playing || loading ? pauseLabel : playLabel}
            aria-busy={loading}
            onClick={() => play()}
          >
            {playing || loading ? (
              <Pause size={22} fill="currentColor" />
            ) : (
              <Play size={22} fill="currentColor" />
            )}
            {loading ? ui.readerLoading : playing ? pauseLabel : playLabel}
          </button>
          <button
            type="button"
            className="icon-button replay-button"
            aria-label={ui.readerReplay}
            onClick={() => {
              stop();
              if (audio.current) audio.current.currentTime = 0;
              play(true, !!audio.current?.error || !!mediaError);
            }}
          >
            <RefreshCw size={19} />
          </button>
        </div>
        <button
          type="button"
          className="page-arrow"
          disabled={page >= story.pages.length - 1}
          aria-label={ui.readerNext}
          onClick={() => {
            stop();
            soundscape.playPageTurn();
            setPage((p) => p + 1);
          }}
        >
          <ChevronRight size={25} />
        </button>
      </div>

      {chapters.length > 1 && (
        <nav className="chapter-nav-bar" aria-label="Chapters">
          {chapters.map((ch, idx) => {
            const isCurrent = page >= ch.startPage && page <= ch.endPage;
            return (
              <button
                type="button"
                key={idx}
                className={"chapter-nav-chip " + (isCurrent ? "active" : "")}
                onClick={() => {
                  stop();
                  soundscape.playPageTurn();
                  setPage(ch.startPage);
                }}
              >
                <span>{ch.title}</span>
                <small className="chapter-page-range">
                  ({ch.startPage + 1}–{ch.endPage + 1})
                </small>
              </button>
            );
          })}
        </nav>
      )}

      <div className="reader-options">
        <div
          className={
            "page-dots" + (story.pages.length > 12 ? " page-dots-many" : "")
          }
          aria-label={ui.readerPageSelect}
        >
          {story.pages.map((p, i) => (
            <button
              type="button"
              aria-label={ui.readerPageAria(p.number)}
              aria-current={i === page ? "page" : undefined}
              className={i === page ? "current" : i < page ? "visited" : ""}
              key={i}
              onClick={() => {
                stop();
                soundscape.playPageTurn();
                setPage(i);
              }}
            >
              {p.number}
            </button>
          ))}
        </div>
        <label className="toggle">
          <input
            type="checkbox"
            checked={auto}
            onChange={(e) => setAuto(e.target.checked)}
          />
          <span className="toggle-track" />
          {ui.readerAutoTurn}
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={highlightWords}
            onChange={(e) => setHighlightWords(e.target.checked)}
          />
          <span className="toggle-track" />
          {ui.readerHighlightWords}
        </label>
        <label className="pace-select-label">
          <span>{ui.readerSpeedLabel}</span>
          <select
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
          >
            <option value={0.5}>0.5x</option>
            <option value={0.75}>0.75x</option>
            <option value={1.0}>1.0x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
          </select>
        </label>
        {onToggleAmbience && (
          <button
            type="button"
            className={"reader-chip " + (ambienceOn ? "active" : "")}
            aria-pressed={ambienceOn}
            onClick={onToggleAmbience}
          >
            <Trees size={16} />
            {ui.readerAmbienceToggle}
          </button>
        )}
        {bedtime && (
          <label className="toggle">
            <input
              type="checkbox"
              checked={sleepStopAfterBook}
              onChange={(e) => setSleepStopAfterBook(e.target.checked)}
            />
            <span className="toggle-track" />
            {ui.readerSleepStopToggle}
          </label>
        )}
      </div>

      <div className="journey">
        <span>
          <Compass size={16} />
          {ui.readerJourneyTitle}
        </span>
        {Array.from(new Set(story.pages.map((p) => p.area_id))).map((id, i) => (
          <span
            className={
              "journey-stop " + (id === current.area_id ? "current" : "")
            }
            key={id}
          >
            {i > 0 && <span className="journey-line" />}
            <MapPin size={14} />
            <span lang={storyLocale}>{area(id)}</span>
          </span>
        ))}
      </div>

      <section
        className="reader-learning-bar"
        aria-label={ui.readerLearningTitle}
      >
        <div className="learning-triggers">
          <button
            type="button"
            className={"reader-chip " + (learnTab === "vocab" ? "active" : "")}
            aria-expanded={learnTab === "vocab"}
            onClick={() => setLearnTab((t) => (t === "vocab" ? null : "vocab"))}
          >
            <BookOpen size={16} />
            {ui.readerVocabLabel}
          </button>
          {reflectionPrompt && (
            <button
              type="button"
              className={
                "reader-chip " + (learnTab === "reflect" ? "active" : "")
              }
              aria-expanded={learnTab === "reflect"}
              onClick={() =>
                setLearnTab((t) => (t === "reflect" ? null : "reflect"))
              }
            >
              <Lightbulb size={16} />
              {ui.readerReflectLabel}
            </button>
          )}
        </div>

        {learnTab === "vocab" && (
          <div className="learning-panel">
            {vocabItems.length ? (
              vocabItems.map((item) => (
                <div className="vocab-row" key={item.label}>
                  {LANGUAGES.map(([code, langName]) => (
                    <div key={code} className="vocab-cell">
                      <small>{langName}</small>
                      <span lang={code}>{item.values[code] || "—"}</span>
                    </div>
                  ))}
                </div>
              ))
            ) : (
              <p>{ui.readerVocabEmpty}</p>
            )}
          </div>
        )}

        {learnTab === "reflect" && reflectionPrompt && (
          <div className="learning-panel reflect-panel">
            <p lang={storyLocale}>{reflectionPrompt}</p>
            {reflectedPages.includes(current.number) ? (
              <p className="reflect-ack">
                <Sparkles size={16} />
                {ui.readerReflectAck}
              </p>
            ) : (
              <div className="reflect-actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={() => {
                    onAwardSpark?.(`reflect:${book.id}:${current.number}`);
                    setReflectedPages((r) => [...r, current.number]);
                  }}
                >
                  <Sparkles size={16} />
                  {ui.readerReflectAck}
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setLearnTab(null)}
                >
                  {ui.readerReflectSkip}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      <audio
        ref={audio}
        src={clip?.file ? file(clip.file) : undefined}
        preload="metadata"
        onLoadedMetadata={() => {
          setDuration(
            audio.current?.duration || clip?.duration || synthTotalDuration,
          );
        }}
        onPlay={() => {
          if (blocked.current) audio.current?.pause();
          else {
            setPlaying(true);
            setPerformanceCue((c) => c + 1);
          }
        }}
        onPause={() => setPlaying(false)}
        onEnded={ended}
        onError={() => {
          setPlaying(false);
          setLoading(false);
          setMediaError(ui.readerAudioError);
        }}
        onTimeUpdate={() => {
          const t = audio.current?.currentTime || 0;
          setCurrentTime(t);
          setWord(
            clip?.words.find((w) => w.start <= t && t < w.end)?.index ?? -1,
          );
        }}
      />
    </main>
  );
}
