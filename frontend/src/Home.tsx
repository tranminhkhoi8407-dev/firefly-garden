import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Headphones,
  Heart,
  Pause,
  Sparkles,
  RotateCcw,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { FRIEND_GREETINGS, GREETING_HELLO, getUi } from "./i18n";
import { isVerifiedDemoBookIdentity } from "./scenes";
import { friendMeta, FRIENDS } from "./shared";
import { storybookCopy } from "./storybookCopy";
import { soundscape } from "./soundscape";
import { CharacterSprite, Scenery, useReducedMotion } from "./StoryScene";
import type { ChildProfile, LibraryBook, LocaleCode } from "./types";
import {
  fetchOpenAISpeechUrl,
  getLanguageVoiceProfile,
  pickSpecializedBrowserVoice,
  resolveOpenAIVoice,
} from "./voiceProfiles";

// The Vietnamese storyteller voice (firefly guidance and story narration).
const VI_NARRATOR_VOICE = "marin";

// frontend/public/narration/greetings.json, written by scripts/prepare_greetings.py.
type GreetingClip = { text: string; file: string };
type GreetingManifest = {
  calls?: Record<string, string>;
  hello?: Partial<Record<LocaleCode, GreetingClip>>;
  greetings?: Record<string, Partial<Record<LocaleCode, GreetingClip>>>;
};


export function StoryCards({
  books,
  locale = "vi",
  progress = {},
  favorites = [],
  completedIds = [],
  onToggleFavorite,
  onOpen,
}: {
  books: LibraryBook[];
  locale?: string;
  progress?: Record<string, number>;
  favorites?: string[];
  completedIds?: string[];
  onToggleFavorite?: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  const ui = getUi(locale);
  return (
    <div className="story-grid">
      {books.map((book) => {
        const friend = FRIENDS.find((f) => f.id === book.main_id);
        const isAllStarsBook =
          book.id.includes("festival-all-stars") ||
          (book.pages_count || 0) >= 20;
        const useAuthoredCover =
          !isAllStarsBook &&
          !!friend &&
          isVerifiedDemoBookIdentity(
            book.main_id,
            book.mode,
            book.id,
            book.species,
            book.color,
          );
        const displayTitle =
          book.titles?.[locale] || book.titles?.vi || book.title;
        const savedPage = progress[book.id];
        const isFav = favorites.includes(book.id);
        const isDone = completedIds.includes(book.id);
        const meta = friend ? friendMeta(friend.id, locale) : null;
        return (
          <article className="story-card-shell" key={book.id}>
            <button
              className="story-card"
              data-book-id={book.id}
              onClick={() => onOpen(book.id)}
              aria-label={displayTitle}
            >
              <span className="story-cover">
                {useAuthoredCover ? (
                  <CharacterSprite name={`${friend!.id}-1`} />
                ) : (
                  <img
                    className={
                      isAllStarsBook ? "story-cover-ensemble" : undefined
                    }
                    src={book.image}
                    alt={displayTitle}
                    loading="lazy"
                  />
                )}
                <span className="cover-listen" aria-hidden="true">
                  <Headphones size={20} />
                </span>
              </span>
              <span className="story-details">
                {(isAllStarsBook || meta) && (
                  <span className="story-friend-line">
                    {isAllStarsBook
                      ? ui.shelfAllStarsLine
                      : `${meta!.species} ${book.character_name || meta!.name} · ${meta!.value}`}
                  </span>
                )}
                <strong lang={book.titles?.[locale] ? locale : "vi"}>
                  {displayTitle}
                </strong>
                {book.topic && (
                  <span className="story-friend-line">
                    {book.topic.labels[locale] || book.topic.labels.en}
                  </span>
                )}
                {isAllStarsBook && (
                  <span className="epic-story-badge">
                    <Sparkles size={13} />
                    {ui.shelfEpicBadge}
                  </span>
                )}
                <span className="story-meta">
                  <BookOpen size={16} />
                  {ui.shelfPagesMeta(
                    book.pages_count || 8,
                    book.languages?.length || 4,
                  )}
                  <ArrowRight size={18} />
                </span>
                {(typeof savedPage === "number" || isDone) && (
                  <span className="story-progress-line">
                    {isDone ? (
                      <>
                        <CheckCircle2 size={14} />
                        {ui.shelfCompletedBadge}
                      </>
                    ) : (
                      ui.shelfResumePage((savedPage || 0) + 1)
                    )}
                  </span>
                )}
              </span>
            </button>
            {onToggleFavorite && (
              <button
                type="button"
                className={"story-fav-button " + (isFav ? "active" : "")}
                aria-label={isFav ? ui.shelfFavRemove : ui.shelfFavAdd}
                aria-pressed={isFav}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(book.id);
                }}
              >
                <Heart size={18} fill={isFav ? "currentColor" : "none"} />
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}

type Props = {
  locale: string;
  demo: boolean;
  demoReady?: string[];
  bedtime?: boolean;
  childProfile?: ChildProfile | null;
  onAwardSpark?: (sparkId: string) => void;
  onFriend: (id: string) => void;
  onOpenScan: () => void;
  stopAutomaticGuide: () => void;
  guideClip?: string;
};

export default function Home(p: Props) {
  const ui = getUi(p.locale);
  const copy = storybookCopy(p.locale);
  const reduced = useReducedMotion();
  const [guideState, setGuideState] = useState<"idle" | "playing" | "heard">("idle");
  const [guideError, setGuideError] = useState(false);
  const guideAudio = useRef<HTMLAudioElement | null>(null);
  const guideSpeech = useRef<SpeechSynthesisUtterance | null>(null);
  const guidePlayback = useRef(0);
  const [attention, setAttention] = useState<string | null>(null);
  const [activeFriendId, setActiveFriendId] = useState<string | null>(null);
  const [playingGreetingId, setPlayingGreetingId] = useState<string | null>(
    null,
  );
  const [greetingText, setGreetingText] = useState<string | null>(null);
  const speechEpoch = useRef(0);
  const greetingAudio = useRef<HTMLAudioElement | null>(null);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Greetings pre-recorded in the storyteller voice of the firefly guidance
  // (scripts/prepare_greetings.py). They play without any API request.
  const [greetingClips, setGreetingClips] = useState<GreetingManifest>({});

  function cancelGuide() {
    guidePlayback.current++;
    guideAudio.current?.pause();
    guideAudio.current = null;
    if (guideSpeech.current) window.speechSynthesis.cancel();
    guideSpeech.current = null;
  }

  useEffect(() => {
    setGuideState("idle");
    setGuideError(false);
    return cancelGuide;
  }, [p.locale]);

  function toggleGuide() {
    setGuideError(false);
    if (guideState === "playing") {
      cancelGuide();
      setGuideState("heard");
      return;
    }
    p.stopAutomaticGuide();
    stopGreeting();
    const playback = ++guidePlayback.current;
    setGuideState("playing");
    const finish = (failed = false) => {
      if (guidePlayback.current !== playback) return;
      guideAudio.current = null;
      guideSpeech.current = null;
      setGuideError(failed);
      setGuideState("heard");
    };
    const speak = () => {
      if (guidePlayback.current !== playback) return;
      if (!("speechSynthesis" in window)) { finish(true); return; }
      const greeting = new SpeechSynthesisUtterance(copy.guideLine);
      greeting.lang = p.locale === "vi" ? "vi-VN" : p.locale;
      greeting.rate = 0.87;
      greeting.onend = () => finish();
      greeting.onerror = () => finish(true);
      guideSpeech.current = greeting;
      window.speechSynthesis.speak(greeting);
    };
    if (p.locale === "vi" && p.guideClip) {
      const clip = new Audio(p.guideClip);
      guideAudio.current = clip;
      clip.onended = () => finish();
      void clip.play().catch(speak);
    } else {
      speak();
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    fetch("/narration/greetings.json", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : {}))
      .then((clips: GreetingManifest) => setGreetingClips(clips || {}))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      const onVoices = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.("voiceschanged", onVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.("voiceschanged", onVoices);
        stopGreeting();
      };
    }
    return () => {
      stopGreeting();
    };
  }, []);

  const childName = p.childProfile?.name?.trim() || "";

  /** "Chào Danny!" + what the friend says; the hello and body are spoken separately. */
  function greetingParts(friendId: string, locale: LocaleCode) {
    const entry = FRIEND_GREETINGS[friendId]?.[locale] || FRIEND_GREETINGS.bobo.vi;
    const hello = GREETING_HELLO[locale](childName);
    return { entry, hello, body: entry.greeting, text: `${hello} ${entry.greeting}` };
  }

  useEffect(() => {
    // Update visible greeting text if language changes while spotlight open
    if (activeFriendId && greetingText) {
      const safeLocale = (
        p.locale in FRIEND_GREETINGS.mimi ? p.locale : "vi"
      ) as LocaleCode;
      setGreetingText(greetingParts(activeFriendId, safeLocale).text);
    }
  }, [p.locale, childName]);

  function stopGreeting() {
    speechEpoch.current += 1;
    if (fallbackTimer.current !== null) {
      clearTimeout(fallbackTimer.current);
      fallbackTimer.current = null;
    }
    if (greetingAudio.current) {
      greetingAudio.current.onended = null;
      greetingAudio.current.onerror = null;
      greetingAudio.current.pause();
      greetingAudio.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingGreetingId(null);
  }

  function speakGreetingFallback(
    greeting: string,
    friendId: string,
    safeLocale: LocaleCode,
    epoch: number,
  ) {
    if (speechEpoch.current !== epoch) return;
    const entry =
      FRIEND_GREETINGS[friendId]?.[safeLocale] || FRIEND_GREETINGS.bobo.vi;
    const voiceProfile = getLanguageVoiceProfile(safeLocale);
    // Vietnamese greetings use the narrator voice, so no per-friend pitch.
    const narratorOnly = safeLocale === "vi";
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(greeting);
      u.lang = voiceProfile.bcp47;
      const voice = pickSpecializedBrowserVoice(
        safeLocale,
        narratorOnly ? "narrator" : friendId,
      );
      if (voice) u.voice = voice;
      u.pitch = narratorOnly ? 1 : entry.pitch;
      u.rate = narratorOnly ? 0.95 : entry.rate;
      u.onend = () => {
        if (speechEpoch.current === epoch) setPlayingGreetingId(null);
      };
      u.onerror = () => {
        if (speechEpoch.current === epoch) setPlayingGreetingId(null);
      };
      window.speechSynthesis.speak(u);
      fallbackTimer.current = setTimeout(() => {
        if (speechEpoch.current === epoch) setPlayingGreetingId(null);
      }, 6500);
    } else {
      fallbackTimer.current = setTimeout(() => {
        if (speechEpoch.current === epoch) setPlayingGreetingId(null);
      }, 3600);
    }
  }

  function playFriendGreeting(friendId: string) {
    if (playingGreetingId === friendId) {
      stopGreeting();
      return;
    }
    stopGreeting();
    const epoch = speechEpoch.current;
    const safeLocale = (
      p.locale in FRIEND_GREETINGS.mimi ? p.locale : "vi"
    ) as LocaleCode;
    const { hello, body, text } = greetingParts(friendId, safeLocale);

    setGreetingText(text);
    setPlayingGreetingId(friendId);
    soundscape.playFriendMotif(friendId);
    p.onAwardSpark?.(`greet:${friendId}`);

    const alive = () => speechEpoch.current === epoch;
    const voice =
      safeLocale === "vi"
        ? VI_NARRATOR_VOICE
        : resolveOpenAIVoice(safeLocale, friendId);
    const speaker = safeLocale === "vi" ? "narrator" : friendId;
    const playClip = (url: string) =>
      new Promise<boolean>((resolve) => {
        if (!alive()) return resolve(false);
        const audioEl = new Audio(url);
        greetingAudio.current = audioEl;
        audioEl.onended = () => resolve(true);
        audioEl.onerror = () => resolve(false);
        void audioEl.play().catch(() => resolve(false));
      });
    const finish = () => {
      if (alive()) setPlayingGreetingId(null);
    };
    const fallback = () => {
      if (alive()) speakGreetingFallback(text, friendId, safeLocale, epoch);
    };

    void (async () => {
      // 1. The friend's real call (no call for Tilo the turtle).
      const call = greetingClips.calls?.[friendId];
      if (call) {
        // Let the short friend chime finish before the call.
        await new Promise((r) => setTimeout(r, 300));
        await playClip(call);
        if (!alive()) return;
        await new Promise((r) => setTimeout(r, 120));
        if (!alive()) return;
      }
      const prepared = greetingClips.greetings?.[friendId]?.[safeLocale];
      if (prepared && prepared.text === body) {
        // 2. "Chào Danny!" in the storyteller voice: the server caches each name once.
        //    Without a name, or while the API is off, the pre-recorded "Chào bé!" is used.
        const generic = greetingClips.hello?.[safeLocale];
        const named = childName
          ? await fetchOpenAISpeechUrl({ text: hello, language: safeLocale, speaker, voice })
          : null;
        const helloUrl =
          named ||
          (generic && generic.text === GREETING_HELLO[safeLocale]() ? generic.file : null);
        if (!alive()) return;
        if (helloUrl) await playClip(helloUrl);
        if (!alive()) return;
        // 3. The pre-recorded greeting in the same voice as "Lời chào của Đom Đóm".
        if (await playClip(prepared.file)) finish();
        else fallback();
        return;
      }
      const url = await fetchOpenAISpeechUrl({ text, language: safeLocale, speaker, voice });
      if (!alive()) return;
      if (url && (await playClip(url))) finish();
      else fallback();
    })();
  }

  const inspectedFriend = activeFriendId
    ? FRIENDS.find((f) => f.id === activeFriendId) || null
    : null;
  const inspectedMeta = inspectedFriend
    ? friendMeta(inspectedFriend.id, p.locale)
    : null;
  const inspectedReady = inspectedFriend
    ? !p.demo || p.demoReady?.includes(inspectedFriend.id)
    : false;
  const safeLocale = (
    p.locale in FRIEND_GREETINGS.mimi ? p.locale : "vi"
  ) as LocaleCode;
  const currentGreetingLine = inspectedFriend
    ? greetingParts(inspectedFriend.id, safeLocale).text
    : null;

  return (
    <main className="garden-home" id="friends">
      <div className="garden-world">
        {p.bedtime ? (
          <img
            className="scene-layer garden-night-art"
            src="/art/r3/garden-night-1536.webp"
            srcSet="/art/r3/garden-night-768.webp 768w, /art/r3/garden-night-1536.webp 1536w"
            sizes="100vw"
            alt=""
          />
        ) : <Scenery garden />}
        <div className="garden-fireflies" data-still={reduced ? "true" : undefined} aria-hidden="true">
          {Array.from({ length: p.bedtime ? 10 : 6 }, (_, index) => (
            <span key={index} className={"firefly-orb f" + (index + 1)} />
          ))}
        </div>
        <div className="garden-chrome">
          <div className="garden-invitation-copy">
            <h1>{childName ? ui.gardenTitleNamed(childName) : ui.gardenTitle}</h1>
            <p>{copy.guideLine}</p>
            <button
              type="button"
              className="garden-guide-button"
              aria-pressed={guideState === "playing"}
              onClick={toggleGuide}
            >
              {guideState === "playing" ? <Square size={16} fill="currentColor" />
                : guideState === "heard" ? <RotateCcw size={17} /> : <Volume2 size={19} />}
              {guideState === "playing" ? copy.stopGuide
                : guideState === "heard" ? copy.replayGuide : copy.hearGuide}
            </button>
            {guideError && <p className="garden-guide-error" role="status">{copy.audioUnavailable}</p>}
          </div>
          <button type="button" className="garden-scan-cta" onClick={p.onOpenScan}>
            <Camera size={20} /> <span>{copy.choosePhoto}</span>
          </button>
        </div>

        <div className="garden-actors" aria-label={ui.gardenSelectFriend}>
          {FRIENDS.map((friend) => {
            const meta = friendMeta(friend.id, p.locale);
            const isAttending =
              attention === friend.id || activeFriendId === friend.id;
            const isTalkingHere =
              playingGreetingId === friend.id || activeFriendId === friend.id;
            return (
              <button
                className={`garden-friend friend-${friend.id} ${isAttending ? "attending" : ""} ${playingGreetingId === friend.id ? "greeting-active" : ""}`}
                key={friend.id}
                aria-label={ui.friendChooseAria(meta.species, meta.name)}
                aria-describedby={`ready-${friend.id}`}
                aria-expanded={activeFriendId === friend.id}
                onPointerEnter={() => setAttention(friend.id)}
                onPointerLeave={() => setAttention(null)}
                onFocus={() => setAttention(friend.id)}
                onBlur={() => setAttention(null)}
                onClick={() => {
                  setAttention(friend.id);
                  const openingNew = activeFriendId !== friend.id;
                  if (openingNew) {
                    cancelGuide();
                    setGuideState((state) => state === "playing" ? "heard" : state);
                    p.stopAutomaticGuide();
                    setActiveFriendId(friend.id);
                    playFriendGreeting(friend.id);
                  } else {
                    stopGreeting();
                    setGreetingText(null);
                    setActiveFriendId(null);
                  }
                }}
              >
                <span className="friend-ground-shadow" />
                <CharacterSprite
                  eager
                  name={`${friend.id}-${isTalkingHere ? 2 : 1}`}
                />
                <span className="garden-name">
                  <strong>{meta.name}</strong>
                  <small>
                    {meta.species} · {meta.value}
                  </small>
                </span>
                <span className="sr-only" id={`ready-${friend.id}`}>
                  {p.demo
                    ? p.demoReady?.includes(friend.id)
                      ? ui.gardenReadyDemo
                      : ui.gardenUnavailableDemo
                    : ui.gardenReadyLive}
                </span>
              </button>
            );
          })}
        </div>

        {inspectedFriend && inspectedMeta && (
          <aside
            className={`friend-spotlight tone-${inspectedFriend.tone}`}
            aria-label={`${inspectedMeta.species} ${inspectedMeta.name}`}
          >
            <button
              type="button"
              className="icon-button friend-spotlight-close"
              aria-label={ui.closeLabel}
              onClick={() => {
                stopGreeting();
                setGreetingText(null);
                setActiveFriendId(null);
              }}
            >
              <X size={18} />
            </button>
            <div className="friend-spotlight-head">
              <div className="friend-spotlight-medallion">
                <CharacterSprite
                  eager
                  name={`${inspectedFriend.id}-${playingGreetingId === inspectedFriend.id ? 2 : 1}`}
                  className="friend-spotlight-art"
                />
              </div>
              <div>
                <p className="friend-spotlight-tag">
                  {inspectedMeta.species} · {inspectedMeta.value}
                </p>
                <h2>{inspectedMeta.name}</h2>
                <p className="friend-spotlight-slogan">
                  “{inspectedMeta.slogan}”
                </p>
              </div>
            </div>
            {(greetingText || currentGreetingLine) && (
              <div className="friend-greeting-bubble" role="status">
                <span>{greetingText || currentGreetingLine}</span>
              </div>
            )}
            <p className="friend-spotlight-skill">{inspectedMeta.skill}</p>
            <div className="friend-spotlight-actions">
              <button
                type="button"
                className="button light"
                onClick={() => playFriendGreeting(inspectedFriend.id)}
              >
                {playingGreetingId === inspectedFriend.id ? (
                  <Pause size={18} />
                ) : (
                  <Volume2 size={18} />
                )}
                {playingGreetingId === inspectedFriend.id
                  ? ui.gardenStopGreeting
                  : ui.gardenPlayGreeting}
              </button>
              <button
                type="button"
                className="button primary"
                onClick={() => {
                  stopGreeting();
                  setGreetingText(null);
                  setActiveFriendId(null);
                  p.onFriend(inspectedFriend.id);
                }}
              >
                <Sparkles size={18} />
                {ui.gardenOpenStory}
                <ArrowRight size={18} />
              </button>
            </div>
            <p className="friend-spotlight-note">
              <span>
                {inspectedReady ? ui.gardenReadyDemo : ui.gardenUnavailableDemo}{" "}
                · {ui.gardenGreetingNotice}
              </span>
              <a href="/voice-studio.html" className="spotlight-studio-link">
                {ui.gardenStudioVoiceLink}
              </a>
            </p>
          </aside>
        )}
      </div>
    </main>
  );
}
