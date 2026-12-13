import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Compass,
  ChevronDown,
  Flower2,
  Globe2,
  Leaf,
  LoaderCircle,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Trees,
  Upload,
  X,
} from "lucide-react";
import Home from "./Home";
import Bookshelf from "./Bookshelf";
import { getUi } from "./i18n";
import Reader from "./Reader";
import { storybookCopy } from "./storybookCopy";
import VocabularyGarden from "./VocabularyGarden";
import { vocabulary } from "./vocabulary";
import { friendSprite } from "./presentation";
import {
  api,
  awardSpark,
  Brand,
  friendMeta,
  FRIENDS,
  getSparks,
  LANGUAGES,
  Modal,
  save,
  stored,
} from "./shared";
import { soundscape } from "./soundscape";
import PhotoJourney from "./PhotoJourney";
import PoseReview from "./PoseReview";
import DiscoveryChecklist from "./DiscoveryChecklist";
import Discover from "./Discover";
import { CHILD_FEATURES, type FeatureId, markFeature, useDiscovered } from "./discovery";
import { discoveryCopy } from "./discoveryCopy";
import type {
  Book,
  ChildProfile,
  DemoReadiness,
  Health,
  Job,
  LibraryBook,
  Photo,
  World,
} from "./types";

const INTRO_GUIDANCE_CLIPS = [
  "Có một khu vườn, nơi mỗi người bạn đều có một điều tuyệt vời để sẻ chia.",
  "Dũng cảm, tò mò, tử tế, sáng tạo và kiên trì. Cùng nhau, những điều nhỏ làm nên phép màu.",
  "Một bức ảnh nhỏ sẽ mở ra chuyến phiêu lưu mới. Mình cùng chọn một người bạn nhé!",
];

export default function App() {
  const [chosenFriend, setChosenFriend] = useState("bobo");
  const [readinessCheck, setReadinessCheck] = useState(false);
  const [world, setWorld] = useState<World | null>(null),
    [health, setHealth] = useState<Health | null>(null),
    [photos, setPhotos] = useState<Photo[]>([]),
    [library, setLibrary] = useState<LibraryBook[]>([]);
  const [childProfile, setChildProfile] = useState<ChildProfile>(() =>
    stored<ChildProfile>("firefly-child-profile-v1", {
      name: "",
      age: 6,
      completedWelcome: false,
    }),
  );
  const [view, setView] = useState<
      "welcome" | "scan" | "home" | "shelf" | "reader" | "discover"
    >("welcome"),
    [book, setBook] = useState<Book | null>(null),
    [locale, setLocale] = useState<string>(() =>
      stored("firefly-locale", "vi"),
    );
  const [sound, setSound] = useState<boolean>(() =>
      stored("firefly-guidance-sound", true),
    ),
    [intro, setIntro] = useState<number | null>(null),
    [adult, setAdult] = useState(false),
    [completed, setCompleted] = useState(false),
    [languages, setLanguages] = useState(false);
  const [bedtime, setBedtime] = useState<boolean>(() =>
    stored("firefly-bedtime", false),
  );
  const [ambienceOn, setAmbienceOn] = useState(false);
  const [ambienceVolume, setAmbienceVolume] = useState<number>(() =>
    stored("firefly-ambience-vol", 0.28),
  );
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() =>
    stored("firefly-sfx", true),
  );
  const [personalBookIds, setPersonalBookIds] = useState<string[]>(() =>
    stored("firefly-personal-books-v1", []),
  );
  const [completionVocabulary, setCompletionVocabulary] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"preferences" | "adults">("preferences");

  const [job, setJob] = useState<Job | null>(null),
    [jobOpen, setJobOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [token, setToken] = useState(""),
    [selected, setSelected] = useState<string[]>([]),
    [uploading, setUploading] = useState(false);
  const [flowers, setFlowers] = useState<string[]>(() =>
    stored("firefly-flowers", []),
  );
  const [sparks, setSparks] = useState<string[]>(() => getSparks());
  const [readingProgress, setReadingProgress] = useState<
    Record<string, number>
  >(() => stored("firefly-progress-v1", {}));
  const [favorites, setFavorites] = useState<string[]>(() =>
    stored("firefly-favorites-v1", []),
  );
  const [characterVoice, setCharacterVoice] = useState<boolean>(() =>
    stored("firefly-character-voice", true),
  );
  const [readiness, setReadiness] = useState<DemoReadiness | null>(null),
    [demoChoice, setDemoChoice] = useState<string[] | null>(null),
    [refreshing, setRefreshing] = useState(false),
    [recovery, setRecovery] = useState<{
      label: string;
      run: () => void;
    } | null>(null),
    [pollError, setPollError] = useState("");

  const starting = useRef(false),
    generation = useRef(0),
    opening = useRef<AbortController | null>(null),
    submission = useRef<AbortController | null>(null),
    jobVisible = useRef(jobOpen);
  jobVisible.current = jobOpen;
  const guidanceAudio = useRef<HTMLAudioElement | null>(null);
  const currentView = useRef(view);
  currentView.current = view;
  const [guidanceClips, setGuidanceClips] = useState<
    Record<string, { file: string; duration: number }>
  >({});

  const ui = getUi(locale);
  const copy = storybookCopy(locale);
  const discovery = discoveryCopy(locale);
  const discovered = useDiscovered();

  const rememberPersonalBook = useCallback((id: string) => {
    setPersonalBookIds((ids) => {
      if (ids.includes(id)) return ids;
      const next = [...ids, id];
      save("firefly-personal-books-v1", next);
      markFeature("create");
      return next;
    });
  }, []);


  const headers = () => ({
    "Content-Type": "application/json",
    ...(token ? { "X-Admin-Token": token } : {}),
  });

  async function refresh(signal?: AbortSignal) {
    setRefreshing(true);
    try {
      const [w, h, p, l] = await Promise.all([
        api<World>("/api/world", { signal }, locale),
        api<Health>("/api/health", { signal }, locale),
        api<Photo[]>("/api/photos", { signal }, locale),
        api<LibraryBook[]>("/api/library", { signal }, locale),
      ]);
      const ready =
        h.mode === "demo"
          ? await api<DemoReadiness>("/api/demo/readiness", { signal }, locale)
          : null;
      if (signal?.aborted) return;
      setWorld(w);
      setHealth(h);
      setPhotos(p);
      setLibrary(l);
      setReadiness(ready);
    } finally {
      if (!signal?.aborted) setRefreshing(false);
    }
  }

  function refreshWithRecovery() {
    setError("");
    setRecovery(null);
    void refresh().catch((e) => {
      setError((e as Error).message);
      setRecovery({ label: ui.errors.reloadGarden, run: refreshWithRecovery });
    });
  }

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal).catch((e) => {
      if (controller.signal.aborted) return;
      setError((e as Error).message);
      setRecovery({ label: ui.errors.reloadGarden, run: refreshWithRecovery });
    });
    void api<Record<string, { file: string; duration: number }>>(
      "/narration/guidance.json",
      { signal: controller.signal },
      locale,
    )
      .then(setGuidanceClips)
      .catch(() => {});
    return () => {
      controller.abort();
      opening.current?.abort();
      submission.current?.abort();
      stopGuidance();
      soundscape.stopAmbience();
    };
  }, []);

  useEffect(() => {
    if (view !== "reader") {
      soundscape.stopAmbience();
      setAmbienceOn(false);
    }
  }, [view]);

  useEffect(() => {
    save("firefly-locale", locale);
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    save("firefly-guidance-sound", sound);
    if (!sound) stopGuidance();
  }, [sound]);

  useEffect(() => {
    save("firefly-bedtime", bedtime);
  }, [bedtime]);

  useEffect(() => {
    save("firefly-ambience-vol", ambienceVolume);
    soundscape.setSettings({ volume: ambienceVolume });
  }, [ambienceVolume]);

  useEffect(() => {
    save("firefly-sfx", sfxEnabled);
    soundscape.setSettings({ sfxEnabled });
  }, [sfxEnabled]);

  useEffect(() => {
    if (!languages) return;
    const closeMenu = (e: MouseEvent) => {
      if (!(e.target as HTMLElement)?.closest(".language-menu")) {
        setLanguages(false);
      }
    };
    window.addEventListener("mousedown", closeMenu);
    return () => window.removeEventListener("mousedown", closeMenu);
  }, [languages]);

  function toggleAmbience() {
    if (ambienceOn) {
      soundscape.stopAmbience();
      setAmbienceOn(false);
    } else {
      soundscape.setSettings({ volume: ambienceVolume, sfxEnabled });
      soundscape.startAmbience();
      setAmbienceOn(true);
    }
  }

  function toggleBedtime() {
    if (!bedtime) markFeature("bedtime");
    setBedtime((b) => !b);
  }

  function handlePageSaved(bookId: string, pageIndex: number) {
    setReadingProgress((prev) => {
      if (prev[bookId] === pageIndex) return prev;
      const next = { ...prev, [bookId]: pageIndex };
      save("firefly-progress-v1", next);
      return next;
    });
  }

  function handleAwardSpark(sparkId: string) {
    const res = awardSpark(sparkId);
    if (res.added) {
      setSparks(res.next);
      soundscape.playSparkChime();
    }
  }

  function toggleFavorite(bookId: string) {
    markFeature("shelf");
    setFavorites((prev) => {
      const next = prev.includes(bookId)
        ? prev.filter((id) => id !== bookId)
        : [...prev, bookId];
      save("firefly-favorites-v1", next);
      return next;
    });
  }

  function stopGuidance() {
    guidanceAudio.current?.pause();
    guidanceAudio.current = null;
  }

  function say(viKey: string) {
    stopGuidance();
    if (currentView.current === "reader" || locale !== "vi") return;
    const clip = guidanceClips[viKey];
    if (sound && clip) {
      const audio = new Audio(clip.file);
      guidanceAudio.current = audio;
      void audio.play().catch(() => {});
    }
  }

  function friends() {
    setView("home");
    setTimeout(
      () =>
        document.getElementById("friends")?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : "smooth",
          block: "start",
        }),
      50,
    );
    setTimeout(() => say("Chạm vào một người bạn nhé."), 150);
  }

  function finishIntro() {
    setIntro(null);
    save("firefly-intro-seen", true);
    stopGuidance();
    friends();
  }

  useEffect(() => {
    if (intro === null) return;
    const clipKey = INTRO_GUIDANCE_CLIPS[intro];
    if (clipKey) say(clipKey);
    const t = setTimeout(
      () => {
        if (intro < 2) setIntro(intro + 1);
        else finishIntro();
      },
      sound && locale === "vi" && clipKey
        ? Math.max(6500, (guidanceClips[clipKey]?.duration || 0) * 1000 + 650)
        : 6500,
    );
    return () => {
      clearTimeout(t);
      stopGuidance();
    };
  }, [intro, sound, locale]);

  // A partial book gains its other languages, voices and pose sheet while the child reads.
  useEffect(() => {
    if (!book || book.result.status !== "partial") return;
    const id = book.id;
    let stopped = false;
    const timer = setInterval(async () => {
      try {
        const fresh = await api<Book>("/api/books/" + id, {}, locale);
        if (stopped) return;
        if (
          fresh.result.status !== "partial" ||
          Object.keys(fresh.stories).length !== Object.keys(book.stories).length
        ) {
          setBook((current) => (current && current.id === id ? fresh : current));
        }
      } catch {
        // Keep reading; the next tick tries again.
      }
    }, 8000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [book, locale]);

  async function openBook(id: string, allowed: () => boolean = () => true) {
    stopGuidance();
    opening.current?.abort();
    const controller = new AbortController();
    opening.current = controller;
    setError("");
    setRecovery(null);
    setBusy(true);
    try {
      const b = await api<Book>(
        "/api/books/" + id,
        { signal: controller.signal },
        locale,
      );
      if (controller.signal.aborted || !allowed()) return;
      setBook(b);
      const titles = Object.fromEntries(
        Object.entries(b.stories).map(([language, story]) => [
          language,
          story.title,
        ]),
      );
      const savedBook: LibraryBook = {
        id: b.id,
        main_id: b.result.main_id,
        supporting_id: b.result.supporting_id,
        mode: b.result.mode,
        title: titles[locale] || titles.en || Object.values(titles)[0],
        titles,
        languages: Object.keys(b.stories),
        image: b.files_url + b.result.character_file,
        species: b.result.scan.species,
        color: b.result.scan.color,
        pages_count: (b.stories[locale] || b.stories.en).pages.length,
        topic: b.result.topic,
        collection: !b.id.startsWith("sample-") && b.result.personalization?.character_name
          ? "personal" : "prepared",
        character_name: b.world?.characters.find(
          (actor) => actor.id === b.result.main_id,
        )?.given_name,
      };
      setLibrary((current) => [
        { ...current.find((entry) => entry.id === b.id), ...savedBook },
        ...current.filter((entry) => entry.id !== b.id),
      ]);
      save("firefly-last-book-v1", b.id);
      setView("reader");
      setJobOpen(false);
      setDemoChoice(null);
      setAdult(false);
      setCompleted(false);
      window.scrollTo({ top: 0 });
    } catch (e) {
      if (controller.signal.aborted) return;
      setError((e as Error).message);
      setRecovery({
        label: ui.errors.reopenBook,
        run: () => void openBook(id),
      });
    } finally {
      if (opening.current === controller) setBusy(false);
    }
  }

  async function openDemo(ids: string[]) {
    if (starting.current) return;
    starting.current = true;
    setReadinessCheck(true);
    stopGuidance();
    setBusy(true);
    setError("");
    setRecovery(null);
    try {
      const ready = await api<DemoReadiness>(
        "/api/demo/readiness",
        undefined,
        locale,
      );
      setReadiness(ready);
      const match =
        ids.length === 1 &&
        ready.photos.find((p) => p.photo_id === ids[0] && p.status === "ready");
      setReadinessCheck(false);
      if (match && match.book_id) await openBook(match.book_id);
      else {
        setAdult(false);
        setDemoChoice(ids);
      }
    } catch (e) {
      setError((e as Error).message);
      setRecovery({
        label: ui.errors.recheckDemo,
        run: () => void openDemo(ids),
      });
    } finally {
      starting.current = false;
      setReadinessCheck(false);
      setBusy(false);
    }
  }

  async function makeBook(ids: string[]) {
    stopGuidance();
    if (starting.current || !ids.length) return;
    if (health?.mode === "demo") {
      await openDemo(ids);
      return;
    }
    if (job && ["queued", "running"].includes(job.status)) {
      setAdult(false);
      setJobOpen(true);
      return;
    }
    starting.current = true;
    generation.current += 1;
    submission.current?.abort();
    const controller = new AbortController();
    submission.current = controller;
    setJob(null);
    setPollError("");
    setError("");
    setRecovery(null);
    setAdult(false);
    setJobOpen(true);
    setBusy(true);
    try {
      const j = await api<Job>(
        "/api/jobs",
        {
          method: "POST",
          headers: headers(),
          body: JSON.stringify({ photo_ids: ids }),
          signal: controller.signal,
        },
        locale,
      );
      setJob(j);
      setAdult(false);
    } catch (e) {
      if (controller.signal.aborted) return;
      setError((e as Error).message);
      setRecovery({ label: ui.errors.retryJob, run: () => void makeBook(ids) });
      setJobOpen(false);
    } finally {
      setBusy(false);
      starting.current = false;
    }
  }

  function chooseFriend(id: string) {
    markFeature("friends");
    setChosenFriend(id);
    if (!health) {
      refreshWithRecovery();
      return;
    }
    const photo = photos.find((p) => p.main_id === id && p.show_in_picker);
    if (photo) void makeBook([photo.id]);
    else setError(ui.photoPreparing);
  }

  useEffect(() => {
    if (!job || !["queued", "running"].includes(job.status) || pollError)
      return;
    const controller = new AbortController(),
      epoch = generation.current;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const next = await api<Job>(
          "/api/jobs/" + job!.id,
          { signal: controller.signal },
          locale,
        );
        if (controller.signal.aborted || generation.current !== epoch) return;
        setJob(next);
        if (next.status === "complete") {
          void refresh().catch(() => {});
          const first = next.summary?.photos.find(
            (p) => p.status === "complete",
          );
          if (first && jobVisible.current)
            void openBook(
              first.id,
              () => generation.current === epoch && jobVisible.current,
            );
        }
        if (["queued", "running"].includes(next.status))
          timer = setTimeout(poll, 1000);
      } catch (e) {
        if (!controller.signal.aborted) setPollError((e as Error).message);
      }
    }
    timer = setTimeout(poll, 500);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [job?.id, job?.status, pollError]);

  function finishBook() {
    if (!book) return;
    markFeature("finish");
    const next = [...new Set([...flowers, book.id])];
    setFlowers(next);
    save("firefly-flowers", next);
    handleAwardSpark(`finish:${book.id}`);
    setCompletionVocabulary(false);
    setCompleted(true);
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      const ids = [];
      for (const file of Array.from(files).slice(0, 10)) {
        const body = new FormData();
        body.append("file", file);
        const row = await api<Photo>(
          "/api/uploads",
          {
            method: "POST",
            headers: token ? { "X-Admin-Token": token } : {},
            body,
          },
          locale,
        );
        ids.push(row.id);
      }
      await refresh();
      setSelected(ids);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function adultOpen() {
    setSettingsTab("preferences");
    setAdult(true);
  }

  function showShelf() {
    stopGuidance();
    setView("shelf");
    setBook(null);
    window.scrollTo({ top: 0 });
    void refresh().catch(() => {});
  }

  function showPhotoEntry() {
    stopGuidance();
    setAdult(false);
    setView("scan");
    setBook(null);
    window.scrollTo({ top: 0 });
  }

  const lastBookId = stored<string>("firefly-last-book-v1", "");

  // "Try it" in the grown-ups' checklist: go to the place where the feature is used.
  function showDiscover() {
    stopGuidance();
    setAdult(false);
    setView("discover");
    setBook(null);
    window.scrollTo({ top: 0 });
  }

  // A card on the Explore page: go to the place where the feature is used.
  function tryFeature(id: FeatureId) {
    setAdult(false);
    if (id === "create") return showPhotoEntry();
    if (id === "friends") return friends();
    if (id === "shelf") return showShelf();
    if (id === "language") return setLanguages(true);
    if (id === "bedtime") {
      if (!bedtime) toggleBedtime();
      return;
    }
    if (book && view === "reader") return;
    const target = (lastBookId && library.some((b) => b.id === lastBookId) ? lastBookId : "") || library[0]?.id;
    if (target) void openBook(target);
    else showShelf();
  }
  // Reading history also recovers personal books saved before the shelf split.
  const localBooks = new Set([...personalBookIds, ...Object.keys(readingProgress), ...favorites, ...flowers, lastBookId]);
  const completionLanguage = LANGUAGES.find(([code]) => code === locale && book?.stories[code])?.[0]
    || LANGUAGES.find(([code]) => book?.stories[code])?.[0] || "vi";
  const completionStory = completed ? book?.stories[completionLanguage] : undefined;
  const completionTerms = completionStory ? vocabulary(completionStory, completionLanguage) : [];

  const activeFriend =
    FRIENDS.find((f) => f.id === book?.result.main_id) || FRIENDS[0];
  const activeFriendDisplay = friendMeta(activeFriend.id, locale);
  const terminal = !!job && !["queued", "running"].includes(job.status);
  const readyResult = job?.summary?.photos.find((p) => p.status === "complete");
  const unknown = job?.summary?.photos.some(
    (p) => p.status === "skipped_unknown",
  );
  const demoOptions = (readiness?.photos || []).filter(
    (p) => p.status === "ready" && p.book_id,
  );

  if (view === "welcome" || view === "scan") {
    return (
      <PhotoJourney
        locale={locale}
        onLocale={setLocale}
        profile={childProfile}
        onProfile={(next) => {
          setChildProfile(next);
          save("firefly-child-profile-v1", next);
        }}
        photos={photos}
        onOpenBook={openBook}
        onBookReady={rememberPersonalBook}
        onShelf={showShelf}
        opening={busy}
        openError={error}
        onRetryOpen={recovery?.run}
        onClearOpenError={() => {
          setError("");
          setRecovery(null);
        }}
        onDemo={() => setView("home")}
      />
    );
  }

  return (
    <div
      className={
        "firefly-shell view-" + view + (bedtime ? " bedtime-shell" : "")
      }
    >
      <a className="skip-link" href="#main-content">
        {ui.skipToContent}
      </a>
      <header className="site-header">
        <div className="nav-inner">
          <button
            className="brand-button"
            aria-label={ui.navGarden}
            onClick={() => {
              setView("home");
              setBook(null);
              window.scrollTo({ top: 0 });
            }}
          >
            <Brand locale={locale} />
          </button>
          <nav aria-label={ui.navAria}>
            <button
              className={view === "home" ? "active" : ""}
              onClick={() => {
                setView("home");
                setBook(null);
              }}
            >
              {ui.navGarden}
            </button>
            <button
              className="new-story-entry"
              onClick={showPhotoEntry}
            >
              <Camera size={16} />
              <span>{ui.navScan}</span>
            </button>
            <button
              className={view === "shelf" ? "active" : ""}
              onClick={showShelf}
            >
              {copy.shelf}
            </button>
            <button
              className={"discover-entry" + (view === "discover" ? " active" : "")}
              aria-label={discovery.navAria(discovered.length, CHILD_FEATURES.length)}
              onClick={showDiscover}
            >
              <Compass size={16} />
              <span>{discovery.nav}</span>
              <span className="discover-count" aria-hidden="true">
                {discovered.length}/{CHILD_FEATURES.length}
              </span>
            </button>
          </nav>
          <div className="nav-tools">
            <div className="language-menu">
              <button
                className="language-button"
                aria-label={ui.languageAria}
                aria-expanded={languages}
                onClick={() => setLanguages(!languages)}
              >
                <Globe2 size={17} />
                <span>{LANGUAGES.find((l) => l[0] === locale)?.[1]}</span>
                <ChevronDown size={13} />
              </button>
              {languages && (
                <div className="language-options">
                  {LANGUAGES.map(([id, label]) => (
                    <button
                      key={id}
                      lang={id}
                      onClick={() => {
                        setLocale(id);
                        if (id !== locale) markFeature("language");
                        setLanguages(false);
                      }}
                    >
                      {label}
                      {locale === id && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              className={
                "icon-button bedtime-toggle " + (bedtime ? "active" : "")
              }
              aria-label={bedtime ? ui.bedtimeOnAria : ui.bedtimeOffAria}
              title={bedtime ? ui.bedtimeOnAria : ui.bedtimeOffAria}
              aria-pressed={bedtime}
              onClick={toggleBedtime}
            >
              <Moon size={18} />
            </button>
            <span className="nav-divider" />
            <button
              className="adult-entry"
              aria-label={copy.settings}
              onClick={() => adultOpen()}
            >
              <Settings size={19} />
              <span>{copy.settings}</span>
            </button>
          </div>
        </div>
      </header>

      <div id="main-content" tabIndex={-1}>
        {view === "reader" && book ? (
          <Reader
            key={book.id}
            book={book}
            world={book.world || world}
            locale={locale}
            onExit={() => {
              setView("home");
              setBook(null);
            }}
            onComplete={finishBook}
            onError={setError}
            characterVoice={characterVoice}
            ambienceOn={ambienceOn}
            bedtime={bedtime}
            onToggleAmbience={toggleAmbience}
            onToggleBedtime={toggleBedtime}
            onPageSaved={handlePageSaved}
            onAwardSpark={handleAwardSpark}
            initialPage={readingProgress[book.id] || 0}
            suspended={adult || intro !== null || completed}
          />
        ) : view === "discover" ? (
          <Discover
            locale={locale}
            backLabel={ui.shelfBack}
            onBack={() => setView("home")}
            onTry={tryFeature}
          />
        ) : view === "home" ? (
          <Home
            locale={locale}
            demo={health?.mode === "demo"}
            demoReady={demoOptions.map((p) => p.main_id || "")}
            bedtime={bedtime}
            childProfile={childProfile}
            onAwardSpark={handleAwardSpark}
            onFriend={chooseFriend}
            onOpenScan={showPhotoEntry}
            stopAutomaticGuide={stopGuidance}
            guideClip={guidanceClips["Chạm vào một người bạn nhé."]?.file}
          />
        ) : (
          <Bookshelf
            books={library}
            personalIds={localBooks}
            lastBook={lastBookId}
            progress={readingProgress}
            favorites={favorites}
            flowers={flowers}
            sparks={sparks.length}
            locale={locale}
            onBack={() => setView("home")}
            onCreate={showPhotoEntry}
            onOpen={(id) => void openBook(id)}
            onFavorite={toggleFavorite}
          />
        )}
      </div>

      {view === "shelf" && (
        <footer className="site-footer">
          <Brand small locale={locale} />
          <span>{ui.footerTagline}</span>
        </footer>
      )}

      {(busy || refreshing) && !jobOpen && (
        <div className="book-opening" role="status" aria-live="polite">
          {busy && <img src={friendSprite(chosenFriend)} alt="" />}
          <div>
            <strong>
              {refreshing
                ? ui.loadingGarden
                : readinessCheck
                  ? ui.loadingCheckDemo
                  : ui.loadingBook}
            </strong>
            {busy && <p>{ui.loadingSubDemo}</p>}
          </div>
        </div>
      )}

      {error && (
        <div className="toast" role="alert">
          <span>{error}</span>
          {recovery && (
            <button
              className="text-button"
              onClick={() => {
                const action = recovery.run;
                setError("");
                setRecovery(null);
                action();
              }}
            >
              {recovery.label}
            </button>
          )}
          <button
            className="icon-button"
            aria-label={ui.dismissToast}
            onClick={() => {
              setError("");
              setRecovery(null);
            }}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {job && !jobOpen && view !== "reader" && (
        <button
          className="job-return button secondary"
          onClick={() => {
            setAdult(false);
            setJobOpen(true);
          }}
        >
          {terminal ? ui.jobReturnReady : ui.jobReturnBuilding}
        </button>
      )}

      {demoChoice && (
        <Modal
          title={ui.demoModalTitle}
          closeLabel={ui.closeLabel}
          onClose={() => setDemoChoice(null)}
        >
          <div className="job-copy">
            <h2>{ui.demoHeading}</h2>
            <p>{ui.demoLead}</p>
            <p>
              {demoOptions.some((p) => demoChoice.includes(p.photo_id))
                ? ui.demoMatchFound
                : ui.demoMatchMissing}
            </p>
            <div className="demo-options">
              {demoOptions.map((p) => (
                <button
                  className="button secondary"
                  key={p.photo_id}
                  disabled={busy}
                  onClick={() => void openBook(p.book_id!)}
                >
                  <BookOpen size={19} />
                  {ui.demoOpenBook(
                    friendMeta(p.main_id || "bobo", locale).name ||
                      p.main_id ||
                      "",
                  )}
                </button>
              ))}
              {!demoOptions.length && <p>{ui.demoNoneFound}</p>}
              <button
                className="text-button"
                onClick={() => {
                  setDemoChoice(null);
                  refreshWithRecovery();
                }}
              >
                {ui.demoRecheck}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {intro !== null && (
        <Modal
          title={ui.introModalTitle}
          closeLabel={ui.closeLabel}
          onClose={finishIntro}
          wide
        >
          <div className={"intro-scene scene-" + intro}>
            {intro === 0 ? (
              <img
                className="intro-garden"
                src="/art/garden.webp"
                alt={ui.introModalTitle}
              />
            ) : (
              <div className="intro-friends">
                {FRIENDS.map((f) => (
                  <img
                    key={f.id}
                    src={"/art/" + f.id + ".webp"}
                    alt={friendMeta(f.id, locale).name}
                  />
                ))}
              </div>
            )}
            <span className="intro-spark">✦</span>
          </div>
          <div className="intro-copy">
            <p className="eyebrow">{ui.introEyebrow}</p>
            <h2>{ui.introSlides[intro]?.title}</h2>
            <p>{ui.introSlides[intro]?.body}</p>
            <div className="intro-progress">
              {ui.introSlides.map((_, i) => (
                <span key={i} className={i === intro ? "current" : ""} />
              ))}
            </div>
            <div className="intro-actions">
              <button className="text-button" onClick={finishIntro}>
                {ui.introSkip}
              </button>
              <button
                className="button primary"
                onClick={() =>
                  intro < 2 ? setIntro(intro + 1) : finishIntro()
                }
              >
                {intro < 2 ? ui.introNext : ui.introEnter}
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </Modal>
      )}

      {jobOpen && (
        <Modal
          title={terminal ? ui.jobTitleDone : ui.jobTitleWorking}
          closeLabel={ui.closeLabel}
          onClose={() => setJobOpen(false)}
        >
          <div className="job-picture">
            <img
              src={
                "/art/" +
                (photos.find((p) => p.id === job?.photo_ids[0])?.main_id ||
                  "mimi") +
                ".webp"
              }
              alt={ui.jobTitleWorking}
            />
            <Sparkles size={26} />
          </div>
          <div className="job-copy">
            <h2>
              {pollError
                ? ui.jobHeadingWaitError
                : readyResult
                  ? ui.jobHeadingReady
                  : terminal
                    ? unknown
                      ? ui.jobHeadingUnknown
                      : ui.jobHeadingFailed
                    : ui.jobHeadingBuilding}
            </h2>
            <p>{ui.errors.generic}</p>
            <div className="job-status" role="status">
              {terminal || pollError ? (
                <Leaf size={18} />
              ) : (
                <LoaderCircle size={18} className="spin" />
              )}
              <span>
                {pollError
                  ? ui.jobHeadingWaitError
                  : terminal
                    ? readyResult
                      ? ui.jobHeadingReady
                      : ui.jobHeadingFailed
                    : ui.stages[job?.photos[0]?.step || ""] ||
                      ui.jobHeadingBuilding}
              </span>
            </div>
            {job && ["failed", "interrupted"].includes(job.status) && (
              <button
                className="button primary"
                onClick={() => void makeBook(job.photo_ids)}
              >
                {ui.jobRetry}
                <ArrowRight size={17} />
              </button>
            )}
            {pollError && (
              <button
                className="button primary"
                onClick={() => setPollError("")}
              >
                {ui.jobRecheckPoll}
              </button>
            )}
            {readyResult && (
              <button
                className="button primary"
                onClick={() => void openBook(readyResult.id)}
              >
                {ui.jobOpenBook}
              </button>
            )}
            <button className="text-button" onClick={() => setJobOpen(false)}>
              {ui.jobBackGarden}
            </button>
          </div>
        </Modal>
      )}

      {adult && (
        <Modal
          title={copy.settings}
          closeLabel={ui.closeLabel}
          onClose={() => setAdult(false)}
          wide
        >
          <div className="settings-heading">
            <Settings size={24} />
            <h2>{copy.settings}</h2>
          </div>
          <div className="shelf-collections settings-tabs" role="group" aria-label={copy.settings}>
            <button type="button" aria-pressed={settingsTab === "preferences"} onClick={() => setSettingsTab("preferences")}>
              <Settings size={16} /> {copy.settings}
            </button>
            <button type="button" aria-pressed={settingsTab === "adults"} onClick={() => setSettingsTab("adults")}>
              <ShieldCheck size={17} /> {copy.adults}
            </button>
          </div>
          {settingsTab === "preferences" ? (
            <div className="settings-preferences">
              <div className="settings-card">
                <h3>{copy.profile}</h3>
                <button className="button light" onClick={showPhotoEntry}>
                  {childProfile.name ? ui.childProfileBadge(childProfile.name, childProfile.age) : ui.scanEditProfileBtn}
                  <ArrowRight size={17} />
                </button>
              <label className="field-label">
                {ui.adultLanguageLabel}
                <select
                  value={locale}
                  onChange={(e) => {
                    setLocale(e.target.value);
                    if (e.target.value !== locale) markFeature("language");
                  }}
                >
                  {LANGUAGES.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="toggle" style={{ marginBottom: 18 }}>
                <input
                  type="checkbox"
                  checked={bedtime}
                  onChange={toggleBedtime}
                />
                <span className="toggle-track" />
                <Moon size={16} />
                {ui.adultBedtimeDefault}
              </label>

              </div>
              <div className="settings-card">
                <h3>{copy.sound}</h3>
              <label className="toggle" style={{ marginBottom: 14 }}>
                <input
                  type="checkbox"
                  checked={sound}
                  onChange={(e) => setSound(e.target.checked)}
                />
                <span className="toggle-track" />
                {copy.guidancePreference}
              </label>

              <label className="toggle" style={{ marginBottom: 14 }}>
                <input
                  type="checkbox"
                  checked={characterVoice}
                  onChange={(e) => {
                    setCharacterVoice(e.target.checked);
                    save("firefly-character-voice", e.target.checked);
                  }}
                />
                <span className="toggle-track" />
                {ui.adultCharacterVoiceToggle}
              </label>

              <label className="toggle" style={{ marginBottom: 14 }}>
                <input
                  type="checkbox"
                  checked={ambienceOn}
                  onChange={toggleAmbience}
                />
                <span className="toggle-track" />
                <Trees size={16} />
                {ui.adultAmbienceToggle}
              </label>

              <label className="field-label" style={{ marginBottom: 14 }}>
                {ui.adultAmbienceVolume} ({Math.round(ambienceVolume * 100)}%)
                <input
                  type="range"
                  min={0.05}
                  max={0.65}
                  step={0.05}
                  value={ambienceVolume}
                  onChange={(e) => setAmbienceVolume(Number(e.target.value))}
                />
              </label>

              <label className="toggle" style={{ marginBottom: 14 }}>
                <input
                  type="checkbox"
                  checked={sfxEnabled}
                  onChange={(e) => setSfxEnabled(e.target.checked)}
                />
                <span className="toggle-track" />
                {ui.adultSfxToggle}
              </label>

              </div>
            </div>
          ) : (
            <div className="adult-grid settings-adults">
              <DiscoveryChecklist locale={locale} onOpen={showDiscover} />
              <div>
                <button className="button light" onClick={() => { setAdult(false); setIntro(0); }}>
                  {ui.introModalTitle}
                </button>
              <p className="small-note" style={{ display: "grid", gap: 6 }}>
                <a href="/voice-studio.html">{ui.adultVoiceStudioLink}</a>
              </p>

              {health?.admin_token_required && (
                <label className="field-label">
                  {ui.adultTokenLabel}
                  <input
                    type="password"
                    value={token}
                    autoComplete="off"
                    onChange={(e) => setToken(e.target.value)}
                  />
                  <small>{ui.adultTokenHelp}</small>
                </label>
              )}

              <label className="upload-box">
                <Upload size={27} />
                <strong>
                  {uploading ? ui.adultUploadBusy : ui.adultUploadIdle}
                </strong>
                <span>{ui.adultUploadSpec}</span>
                <input
                  type="file"
                  aria-label={ui.adultUploadIdle}
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading}
                  onChange={(e) => {
                    void upload(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
              {error && (
                <p className="small-note" role="status">
                  {error}
                </p>
              )}
              <p className="small-note">{ui.adultUploadPrivacy}</p>
            </div>

            <div>
              <p className="field-label">{ui.adultBatchLabel}</p>
              <div className="photo-picker">
                {photos.map((p) => (
                  <label
                    className={selected.includes(p.id) ? "selected" : ""}
                    key={p.id}
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(p.id)}
                      onChange={(e) =>
                        setSelected((s) =>
                          e.target.checked
                            ? [...s, p.id]
                            : s.filter((x) => x !== p.id),
                        )
                      }
                    />
                    <img src={p.url} alt={p.id} />
                    <span>{p.id}</span>
                  </label>
                ))}
              </div>
              <button
                className="button primary"
                disabled={!selected.length || busy}
                onClick={() => void makeBook(selected)}
              >
                {health?.mode === "demo"
                  ? ui.adultBatchDemoCta
                  : ui.adultBatchLiveCta(selected.length)}
                <ArrowRight size={17} />
              </button>
              <p className="small-note">{ui.adultBatchHint}</p>
              </div>
              <PoseReview
                book={book}
                locale={locale}
                token={token}
                onChanged={() => {
                  const id = book?.id;
                  if (!id) return;
                  void api<Book>("/api/books/" + id, {}, locale)
                    .then((fresh) => setBook((current) => (current && current.id === id ? fresh : current)))
                    .catch(() => {});
                }}
              />
            </div>
          )}
        </Modal>
      )}

      {completed && book && (
        <Modal
          title={ui.completionModalTitle}
          closeLabel={ui.closeLabel}
          onClose={() => setCompleted(false)}
          wide={completionVocabulary}
        >
          <div className="completion-art">
            <Flower2 size={93} />
            <img
              className={
                book.id.includes("festival-all-stars")
                  ? "completion-ensemble"
                  : undefined
              }
              src={
                book.id.includes("festival-all-stars") ||
                !book.id.startsWith("sample-")
                  ? `${book.files_url}${book.result.character_file || "character.png"}`
                  : activeFriend.id === "bobo"
                    ? "/art/r3/bobo-8.webp"
                    : friendSprite(activeFriend.id, true)
              }
              alt={
                !book.id.startsWith("sample-")
                  ? book.world?.characters.find(
                      (actor) => actor.id === book.result.main_id,
                    )?.locales[locale]?.name || activeFriendDisplay.name
                  : book.id.includes("festival-all-stars")
                    ? ui.shelfAllStarsLine
                    : activeFriendDisplay.name
              }
            />
            <Sparkles size={26} />
          </div>
          <div className="completion-copy">
            <h2>{ui.completionHeading}</h2>
            <p>{ui.completionBody}</p>
            <button
              className="button primary"
              onClick={() => {
                setCompleted(false);
                showShelf();
              }}
            >
              {ui.completionGoShelf}
              <Flower2 size={18} />
            </button>
            <button
              className="text-button"
              onClick={() => {
                setCompleted(false);
                setView("home");
                setBook(null);
              }}
            >
              {ui.completionMeetAnother}
              <ArrowRight size={16} />
            </button>
          </div>
          <div className="completion-vocabulary">
            <button type="button" className="reader-chip" aria-expanded={completionVocabulary}
              onClick={() => { markFeature("vocab"); setCompletionVocabulary((open) => !open); }}>
              <BookOpen size={17} /> {ui.readerVocabLabel}
            </button>
            {!completionVocabulary && completionTerms.length > 0 && (
              <ul className="completion-terms" lang={completionLanguage}>
                {completionTerms.map((term) => <li key={term.id}>{term.spokenWord}</li>)}
              </ul>
            )}
            {completionVocabulary && (
              <VocabularyGarden key={locale} book={book} world={book.world || world} locale={locale} />
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
