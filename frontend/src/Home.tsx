import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Flower2,
  Headphones,
  Heart,
  Pause,
  Sparkles,
  UserRound,
  Volume2,
  X,
} from "lucide-react";
import { FRIEND_GREETINGS, getUi } from "./i18n";
import { isVerifiedDemoBookIdentity } from "./scenes";
import { friendMeta, FRIENDS } from "./shared";
import { soundscape } from "./soundscape";
import { CharacterSprite, Scenery, useReducedMotion } from "./StoryScene";
import type { ChildProfile, LibraryBook, LocaleCode } from "./types";
import {
  fetchOpenAISpeechUrl,
  getLanguageVoiceProfile,
  pickSpecializedBrowserVoice,
  resolveOpenAIVoice,
} from "./voiceProfiles";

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
  library: LibraryBook[];
  locale: string;
  demo: boolean;
  demoReady?: string[];
  guide: boolean;
  bedtime?: boolean;
  sparksCount?: number;
  childProfile?: ChildProfile | null;
  onAwardSpark?: (sparkId: string) => void;
  onStart: () => void;
  onFriend: (id: string) => void;
  onOpen: (id: string) => void;
  onOpenScan?: () => void;
  onEditProfile?: () => void;
  onShelf: () => void;
  onAdult: () => void;
  onHideGuide: () => void;
};

export default function Home(p: Props) {
  const ui = getUi(p.locale);
  const reduced = useReducedMotion();
  const [attention, setAttention] = useState<string | null>(null);
  const [activeFriendId, setActiveFriendId] = useState<string | null>(null);
  const [playingGreetingId, setPlayingGreetingId] = useState<string | null>(
    null,
  );
  const [greetingText, setGreetingText] = useState<string | null>(null);
  const speechEpoch = useRef(0);
  const greetingAudio = useRef<HTMLAudioElement | null>(null);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(() => {
    // Update visible greeting text if language changes while spotlight open
    if (activeFriendId && greetingText) {
      const safeLocale = (
        p.locale in FRIEND_GREETINGS.mimi ? p.locale : "vi"
      ) as LocaleCode;
      setGreetingText(
        FRIEND_GREETINGS[activeFriendId]?.[safeLocale]?.greeting || null,
      );
    }
  }, [p.locale]);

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
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(greeting);
      u.lang = voiceProfile.bcp47;
      const voice = pickSpecializedBrowserVoice(safeLocale, friendId);
      if (voice) u.voice = voice;
      u.pitch = entry.pitch;
      u.rate = entry.rate;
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
    const entry =
      FRIEND_GREETINGS[friendId]?.[safeLocale] || FRIEND_GREETINGS.bobo.vi;

    setGreetingText(entry.greeting);
    setPlayingGreetingId(friendId);
    soundscape.playFriendMotif(friendId);
    p.onAwardSpark?.(`greet:${friendId}`);

    void fetchOpenAISpeechUrl({
      text: entry.greeting,
      language: safeLocale,
      speaker: friendId,
      voice: resolveOpenAIVoice(safeLocale, friendId),
    }).then((audioUrl) => {
      if (speechEpoch.current !== epoch) return;
      if (!audioUrl) {
        speakGreetingFallback(entry.greeting, friendId, safeLocale, epoch);
        return;
      }
      const audioEl = new Audio(audioUrl);
      greetingAudio.current = audioEl;
      audioEl.onended = () => {
        if (speechEpoch.current === epoch) setPlayingGreetingId(null);
      };
      audioEl.onerror = () => {
        if (speechEpoch.current === epoch) {
          speakGreetingFallback(entry.greeting, friendId, safeLocale, epoch);
        }
      };
      void audioEl.play().catch(() => {
        if (speechEpoch.current === epoch) {
          speakGreetingFallback(entry.greeting, friendId, safeLocale, epoch);
        }
      });
    });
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
    ? FRIEND_GREETINGS[inspectedFriend.id]?.[safeLocale]?.greeting
    : null;

  return (
    <main className="garden-home" id="friends">
      <div className="garden-world">
        <Scenery garden />
        <div className="stage-sunbeams" aria-hidden="true" />
        <div className="stage-petals" aria-hidden="true">
          <span className="stage-petal p1" />
          <span className="stage-petal p2" />
          <span className="stage-petal p3" />
        </div>
        {!reduced && !p.bedtime && (
          <div className="garden-fireflies" aria-hidden="true">
            <span className="firefly-orb f1" />
            <span className="firefly-orb f2" />
            <span className="firefly-orb f3" />
            <span className="firefly-orb f4" />
            <span className="firefly-orb f5" />
            <span className="firefly-orb f6" />
          </div>
        )}
        <div className="garden-invitation-copy">
          <h1>
            {p.childProfile?.name
              ? ui.gardenTitleNamed(p.childProfile.name)
              : ui.gardenTitle}
          </h1>
          <p>{ui.gardenSubtitle}</p>
        </div>

        <div className="garden-top-actions">
          {p.onEditProfile && p.childProfile && (
            <button
              type="button"
              className="child-pill-btn"
              onClick={p.onEditProfile}
            >
              <UserRound size={15} />
              <span>
                {p.childProfile.name
                  ? ui.childProfileBadge(
                      p.childProfile.name,
                      p.childProfile.age,
                    )
                  : `${ui.scanEditProfileBtn} (${p.childProfile.age} ${ui.welcomeAgeUnit})`}
              </span>
            </button>
          )}
          {p.onOpenScan && (
            <button
              type="button"
              className="garden-scan-cta"
              onClick={p.onOpenScan}
            >
              <Camera size={19} />
              <span>{ui.gardenScanButton}</span>
            </button>
          )}
          <div
            className="spark-counter"
            aria-label={ui.sparkLabel(p.sparksCount || 0)}
          >
            <Sparkles size={17} aria-hidden="true" />
            <span>{ui.sparkLabel(p.sparksCount || 0)}</span>
          </div>
          <button className="garden-books" onClick={p.onShelf}>
            <Flower2 size={22} />
            <span>{ui.gardenBooksButton}</span>
            <ArrowRight size={18} />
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
      <button className="text-button" onClick={p.onStart}>
        <Volume2 size={18} /> Lời chào của Đom Đóm
      </button>
      {p.guide && (
        <div className="guide-hint">
          <Volume2 size={18} />
          {ui.gardenFriendHint}
          <button
            className="icon-button"
            aria-label={ui.gardenHideGuide}
            onClick={p.onHideGuide}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </main>
  );
}
