import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Download,
  Flower2,
  Globe2,
  Leaf,
  LoaderCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Home, { StoryCards } from "./Home";
import Reader from "./Reader";
import { friendSprite, presentationFor } from "./presentation";
import { api, Brand, FRIENDS, LANGUAGES, Modal, save, stored } from "./shared";
import type {
  Book,
  DemoReadiness,
  Health,
  Job,
  LibraryBook,
  Photo,
  World,
} from "./types";

const INTRO = [
  [
    "Một khu vườn nhỏ…",
    "Có một khu vườn, nơi mỗi người bạn đều có một điều tuyệt vời để sẻ chia.",
  ],
  [
    "Năm người bạn, năm điều đẹp.",
    "Dũng cảm, tò mò, tử tế, sáng tạo và kiên trì. Cùng nhau, những điều nhỏ làm nên phép màu.",
  ],
  [
    "Câu chuyện đang chờ bạn.",
    "Một bức ảnh nhỏ sẽ mở ra chuyến phiêu lưu mới. Mình cùng chọn một người bạn nhé!",
  ],
];
const STAGES: Record<string, string> = {
  scan: "Đang làm quen với bạn nhỏ",
  character: "Đang vẽ người bạn của bé",
  story: "Đang viết một cuộc phiêu lưu",
  animation: "Đang thêm những cử chỉ đáng yêu",
  audio: "Đang chuẩn bị giọng kể",
  complete: "Cuốn sách đã sẵn sàng",
};

export default function App() {
  const [adultTab, setAdultTab] = useState<"family" | "technical">("family");
  const [chosenFriend, setChosenFriend] = useState("bobo");
  const [readinessCheck, setReadinessCheck] = useState(false);
  const [world, setWorld] = useState<World | null>(null),
    [health, setHealth] = useState<Health | null>(null),
    [photos, setPhotos] = useState<Photo[]>([]),
    [library, setLibrary] = useState<LibraryBook[]>([]);
  const [view, setView] = useState<"home" | "shelf" | "reader">("home"),
    [book, setBook] = useState<Book | null>(null),
    [locale, setLocale] = useState(stored("firefly-locale", "vi"));
  const [sound, setSound] = useState(stored("firefly-guidance-sound", true)),
    [guide, setGuide] = useState(false),
    [intro, setIntro] = useState<number | null>(null),
    [adult, setAdult] = useState(false),
    [inspect, setInspect] = useState(false),
    [completed, setCompleted] = useState(false),
    [languages, setLanguages] = useState(false);
  const [job, setJob] = useState<Job | null>(null),
    [jobOpen, setJobOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [token, setToken] = useState(""),
    [selected, setSelected] = useState<string[]>([]),
    [uploading, setUploading] = useState(false),
    [settings, setSettings] = useState<Record<string, unknown> | null>(null);
  const [flowers, setFlowers] = useState<string[]>(
    stored("firefly-flowers", []),
  );
  const [characterVoice, setCharacterVoice] = useState(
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
  const headers = () => ({
    "Content-Type": "application/json",
    ...(token ? { "X-Admin-Token": token } : {}),
  });
  async function refresh(signal?: AbortSignal) {
    setRefreshing(true);
    try {
      const [w, h, p, l] = await Promise.all([
        api<World>("/api/world", { signal }),
        api<Health>("/api/health", { signal }),
        api<Photo[]>("/api/photos", { signal }),
        api<LibraryBook[]>("/api/library", { signal }),
      ]);
      const ready =
        h.mode === "demo"
          ? await api<DemoReadiness>("/api/demo/readiness", { signal })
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
      setError(e.message);
      setRecovery({ label: "Tải lại khu vườn", run: refreshWithRecovery });
    });
  }
  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal).catch((e) => {
      if (controller.signal.aborted) return;
      setError(e.message);
      setRecovery({ label: "Tải lại khu vườn", run: refreshWithRecovery });
    });
    void api<Record<string, { file: string; duration: number }>>(
      "/narration/guidance.json",
    )
      .then(setGuidanceClips)
      .catch(() => {});
    return () => {
      controller.abort();
      opening.current?.abort();
      submission.current?.abort();
      stopGuidance();
    };
  }, []);
  useEffect(() => {
    save("firefly-locale", locale);
  }, [locale]);
  useEffect(() => {
    save("firefly-guidance-sound", sound);
    if (!sound) stopGuidance();
  }, [sound]);
  function stopGuidance() {
    guidanceAudio.current?.pause();
    guidanceAudio.current = null;
  }
  function say(text: string) {
    stopGuidance();
    if (currentView.current === "reader") return;
    const clip = guidanceClips[text];
    if (sound && clip) {
      const audio = new Audio(clip.file);
      guidanceAudio.current = audio;
      void audio.play().catch(() => {});
    }
  }
  function friends() {
    setView("home");
    setGuide(true);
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
    stopGuidance();
    friends();
  }
  useEffect(() => {
    if (intro === null) return;
    say(INTRO[intro][1]);
    const t = setTimeout(
      () => {
        if (intro < 2) setIntro(intro + 1);
        else finishIntro();
      },
      sound
        ? Math.max(
            6500,
            (guidanceClips[INTRO[intro][1]]?.duration || 0) * 1000 + 650,
          )
        : 6500,
    );
    return () => {
      clearTimeout(t);
      stopGuidance();
    };
  }, [intro, sound]);
  async function openBook(id: string, allowed: () => boolean = () => true) {
    stopGuidance();
    opening.current?.abort();
    const controller = new AbortController();
    opening.current = controller;
    setError("");
    setRecovery(null);
    setBusy(true);
    try {
      const b = await api<Book>("/api/books/" + id, {
        signal: controller.signal,
      });
      if (controller.signal.aborted || !allowed()) return;
      setBook(b);
      setView("reader");
      setJobOpen(false);
      setDemoChoice(null);
      setAdult(false);
      setInspect(false);
      setCompleted(false);
      window.scrollTo({ top: 0 });
    } catch (e) {
      if (controller.signal.aborted) return;
      setError((e as Error).message);
      setRecovery({ label: "Thử mở lại sách", run: () => void openBook(id) });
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
      const ready = await api<DemoReadiness>("/api/demo/readiness");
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
        label: "Kiểm tra lại sách mẫu",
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
    setGuide(false);
    setJobOpen(true);
    setBusy(true);
    try {
      const j = await api<Job>("/api/jobs", {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ photo_ids: ids }),
        signal: controller.signal,
      });
      setJob(j);
      setAdult(false);
    } catch (e) {
      if (controller.signal.aborted) return;
      setError((e as Error).message);
      setRecovery({ label: "Thử tạo lại", run: () => void makeBook(ids) });
      setJobOpen(false);
    } finally {
      setBusy(false);
      starting.current = false;
    }
  }
  function chooseFriend(id: string) {
    setChosenFriend(id);
    if (!health) {
      refreshWithRecovery();
      return;
    }
    const photo = photos.find((p) => p.main_id === id && p.show_in_picker);
    if (photo) void makeBook([photo.id]);
    else
      setError(
        "Ảnh của bạn nhỏ đang được chuẩn bị. Bé thử một người bạn khác nhé.",
      );
  }
  useEffect(() => {
    if (!job || !["queued", "running"].includes(job.status) || pollError)
      return;
    const controller = new AbortController(),
      epoch = generation.current;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const next = await api<Job>("/api/jobs/" + job!.id, {
          signal: controller.signal,
        });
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
    const next = [...new Set([...flowers, book.id])];
    setFlowers(next);
    save("firefly-flowers", next);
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
        const row = await api<Photo>("/api/uploads", {
          method: "POST",
          headers: token ? { "X-Admin-Token": token } : {},
          body,
        });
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
  function adultOpen(section: "family" | "technical" = "family") {
    setAdultTab(section);
    setAdult(true);
    void api<Record<string, unknown>>("/api/settings")
      .then(setSettings)
      .catch((e) => setError(e.message));
  }
  const activeFriend =
    FRIENDS.find((f) => f.id === book?.result.main_id) || FRIENDS[0];
  const terminal = !!job && !["queued", "running"].includes(job.status);
  const readyResult = job?.summary?.photos.find((p) => p.status === "complete");
  const unknown = job?.summary?.photos.some(
    (p) => p.status === "skipped_unknown",
  );
  const demoOptions = (readiness?.photos || []).filter(
    (p) => p.status === "ready" && p.book_id,
  );
  const pendingBonuses = Object.keys(book?.result.bonus_failures ?? {});
  return (
    <div className={"firefly-shell view-" + view}>
      <a className="skip-link" href="#main-content">
        Đến nội dung
      </a>
      <header className="site-header">
        <div className="nav-inner">
          <button
            className="brand-button"
            aria-label="Về khu vườn"
            onClick={() => {
              setView("home");
              setBook(null);
              window.scrollTo({ top: 0 });
            }}
          >
            <Brand />
          </button>
          <nav aria-label="Điều hướng chính">
            <button
              className={view === "home" ? "active" : ""}
              onClick={() => {
                setView("home");
                setBook(null);
              }}
            >
              Khu vườn
            </button>
            <button
              className={view === "shelf" ? "active" : ""}
              onClick={() => {
                setView("shelf");
                setBook(null);
                window.scrollTo({ top: 0 });
              }}
            >
              Tủ sách của bé
            </button>
          </nav>
          <div className="nav-tools">
            <div className="language-menu">
              <button
                className="language-button"
                aria-label="Chọn ngôn ngữ truyện"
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
              className="icon-button guidance-sound"
              aria-label={sound ? "Tắt lời hướng dẫn" : "Bật lời hướng dẫn"}
              title={sound ? "Tắt lời hướng dẫn" : "Bật lời hướng dẫn"}
              aria-pressed={sound}
              onClick={() => setSound(!sound)}
            >
              {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </button>
            <span className="nav-divider" />
            <button
              className="adult-entry"
              aria-label="Dành cho người lớn"
              onClick={() => adultOpen()}
            >
              <Settings size={19} />
              <span>Người lớn</span>
            </button>
          </div>
        </div>
      </header>
      <div id="main-content" tabIndex={-1}>
        {view === "reader" && book ? (
          <Reader
            key={book.id}
            book={book}
            world={world}
            locale={locale}
            onExit={() => {
              setView("home");
              setBook(null);
            }}
            onComplete={finishBook}
            onInspect={() => setInspect(true)}
            onError={setError}
            characterVoice={characterVoice}
            suspended={adult || inspect || intro !== null || completed}
          />
        ) : view === "home" ? (
          <Home
            library={library}
            demo={health?.mode === "demo"}
            demoReady={demoOptions.map((p) => p.main_id || "")}
            guide={guide}
            onStart={() => setIntro(0)}
            onFriend={chooseFriend}
            onOpen={(id) => void openBook(id)}
            onShelf={() => {
              setView("shelf");
              window.scrollTo({ top: 0 });
            }}
            onAdult={() => adultOpen()}
            onHideGuide={() => setGuide(false)}
          />
        ) : (
          <main className="section shelf-page">
            <button className="text-button" onClick={() => setView("home")}>
              <ArrowLeft size={17} />
              Về khu vườn
            </button>
            <div className="shelf-heading">
              <h1>Tủ sách của bé</h1>
              <p>Một cuộc phiêu lưu, một bông hoa nhỏ trong vườn.</p>
            </div>
            <div className="memory-garden">
              <span>
                <Leaf size={19} />
                Khu vườn kỷ niệm
              </span>
              <div>
                {flowers.length ? (
                  flowers.map((id) => (
                    <button
                      className="memory-flower"
                      key={id}
                      aria-label="Mở lại câu chuyện đã nghe"
                      onClick={() => void openBook(id)}
                    >
                      <Flower2 size={45} />
                      <Leaf size={14} />
                      <small>
                        {library.find((b) => b.id === id)?.title ||
                          "Một kỷ niệm đẹp"}
                      </small>
                    </button>
                  ))
                ) : (
                  <p>
                    Nghe hết một cuốn sách, bé sẽ gieo được bông hoa đầu tiên.
                  </p>
                )}
              </div>
            </div>
            {library.length ? (
              <StoryCards books={library} onOpen={(id) => void openBook(id)} />
            ) : (
              <div className="empty-state">
                <BookOpen size={40} />
                <p>Mình cùng tạo cuốn sách đầu tiên nhé!</p>
                <button className="button primary" onClick={friends}>
                  Chọn một người bạn
                </button>
              </div>
            )}
          </main>
        )}
      </div>
      <footer className="site-footer">
        <Brand small />
        <span>Mỗi trang sách, một kỷ niệm nhỏ.</span>
        <button onClick={() => adultOpen("technical")}>
          <ShieldCheck size={16} />
          Kiểm tra kỹ thuật
        </button>
      </footer>
      {(busy || refreshing) && !jobOpen && (
        <div className="book-opening" role="status" aria-live="polite">
          {busy && <img src={friendSprite(chosenFriend)} alt="" />}
          <div>
            <strong>
              {refreshing
                ? "Đang tải khu vườn…"
                : readinessCheck
                  ? "Đang kiểm tra sách mẫu…"
                  : "Đang mở cuốn sách…"}
            </strong>
            {busy && health?.mode === "demo" && (
              <p>Truyện và giọng đọc đã được chuẩn bị trước.</p>
            )}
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
            aria-label="Đóng thông báo"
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
          {terminal
            ? "Xem kết quả cuốn sách"
            : "Quay lại cuốn sách đang chuẩn bị"}
        </button>
      )}
      {demoChoice && (
        <Modal title="Sách mẫu có sẵn" onClose={() => setDemoChoice(null)}>
          <div className="job-copy">
            <h2>Chọn một cuốn sách đã sẵn sàng</h2>
            <p>
              Những cuốn sách này đã có truyện và giọng kể được chuẩn bị trước.
            </p>
            <p>
              {demoOptions.some((p) => demoChoice.includes(p.photo_id))
                ? "Chọn sách mẫu bên dưới để nghe nhé."
                : "Người bạn đã chọn chưa có đủ sách và giọng đọc offline. Mình có thể nghe cùng một người bạn khác nhé."}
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
                  Mở sách mẫu{" "}
                  {FRIENDS.find((f) => f.id === p.main_id)?.name || p.main_id}
                </button>
              ))}
              {!demoOptions.length && (
                <p>
                  Chưa tìm thấy sách nghe đầy đủ. Người lớn có thể kiểm tra tài
                  nguyên mẫu.
                </p>
              )}
              <button
                className="text-button"
                onClick={() => {
                  setDemoChoice(null);
                  refreshWithRecovery();
                }}
              >
                Kiểm tra lại sách mẫu
              </button>
            </div>
          </div>
        </Modal>
      )}
      {intro !== null && (
        <Modal title="Chào mừng đến khu vườn" onClose={finishIntro} wide>
          <div className={"intro-scene scene-" + intro}>
            {intro === 0 ? (
              <img
                className="intro-garden"
                src="/art/garden.webp"
                alt="Cổng vào khu vườn Đom Đóm"
              />
            ) : (
              <div className="intro-friends">
                {FRIENDS.map((f) => (
                  <img key={f.id} src={"/art/" + f.id + ".webp"} alt={f.name} />
                ))}
              </div>
            )}
            <span className="intro-spark">✦</span>
          </div>
          <div className="intro-copy">
            <p className="eyebrow">CHÀO BÉ ĐẾN VỚI ĐOM ĐÓM</p>
            <h2>{INTRO[intro][0]}</h2>
            <p>{INTRO[intro][1]}</p>
            <div className="intro-progress">
              {INTRO.map((_, i) => (
                <span key={i} className={i === intro ? "current" : ""} />
              ))}
            </div>
            <div className="intro-actions">
              <button className="text-button" onClick={finishIntro}>
                Bỏ qua
              </button>
              <button
                className="button primary"
                onClick={() =>
                  intro < 2 ? setIntro(intro + 1) : finishIntro()
                }
              >
                {intro < 2 ? "Tiếp nào" : "Cùng vào khu vườn"}
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </Modal>
      )}
      {jobOpen && (
        <Modal
          title={terminal ? "Kết quả cuốn sách" : "Đang tạo cuốn sách"}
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
              alt="Người bạn đang chuẩn bị một cuốn sách"
            />
            <Sparkles size={26} />
          </div>
          <div className="job-copy">
            <h2>
              {pollError
                ? "Chưa nhận được tiến trình"
                : readyResult
                  ? "Cuốn sách đã sẵn sàng"
                  : terminal
                    ? unknown
                      ? "Một người bạn mới lạ quá!"
                      : "Cuốn sách chưa hoàn tất"
                    : "Cuốn sách đang mở ra…"}
            </h2>
            <p>
              {pollError
                ? "Yêu cầu đã được gửi. Kiểm tra kết nối rồi xem lại tiến trình; không cần tạo yêu cầu mới."
                : terminal && unknown && !readyResult
                  ? "Khu vườn hiện kể chuyện cùng thỏ, mèo, chó, vịt và rùa. Mình thử một người bạn khác nhé."
                  : terminal
                    ? readyResult
                      ? "Mình có thể mở sách ngay hoặc quay lại tủ sách."
                      : "Các bước đã lưu vẫn được giữ. Người lớn có thể kiểm tra kết quả hoặc thử lại từ bước đã lưu."
                    : "Bé ngồi thoải mái nhé. Khu vườn đang chuẩn bị câu chuyện của mình."}
            </p>
            <div className="job-status" role="status">
              {terminal || pollError ? (
                <Leaf size={18} />
              ) : (
                <LoaderCircle size={18} className="spin" />
              )}
              <span>
                {pollError
                  ? "Đã tạm dừng kiểm tra kết nối"
                  : terminal
                    ? readyResult
                      ? "Đã chuẩn bị xong"
                      : job?.status === "interrupted"
                        ? "Đã gián đoạn"
                        : "Chưa hoàn tất"
                    : job?.photos[0]?.step?.startsWith("translate_")
                      ? "Đang kể bằng bốn ngôn ngữ"
                      : STAGES[job?.photos[0]?.step || ""] ||
                        "Đang chuẩn bị những trang sách"}
              </span>
            </div>
            {job?.summary &&
              job.summary.photos.map((p) => (
                <p className="job-result" key={p.id}>
                  {p.status === "complete"
                    ? "✓ Sẵn sàng"
                    : p.status === "skipped_unknown"
                      ? "Bạn nhỏ chưa có trong khu vườn"
                      : "Chưa hoàn tất"}{" "}
                </p>
              ))}
            {job && ["failed", "interrupted"].includes(job.status) && (
              <button
                className="button primary"
                onClick={() => void makeBook(job.photo_ids)}
              >
                Thử lại từ bước đã lưu
                <ArrowRight size={17} />
              </button>
            )}
            {pollError && (
              <button
                className="button primary"
                onClick={() => setPollError("")}
              >
                Kiểm tra tiến trình lại
              </button>
            )}
            {readyResult && (
              <button
                className="button primary"
                onClick={() => void openBook(readyResult.id)}
              >
                Mở cuốn sách
              </button>
            )}
            <button className="text-button" onClick={() => setJobOpen(false)}>
              {terminal ? "Về khu vườn" : "Về khu vườn trong lúc chờ"}
            </button>
          </div>
        </Modal>
      )}
      {adult && (
        <Modal title="Dành cho người lớn" onClose={() => setAdult(false)} wide>
          <div className="adult-header">
            <ShieldCheck size={28} />
            <h2>Cùng bé mở một thế giới nhỏ</h2>
            <p>
              Ảnh riêng, ngôn ngữ mặc định và thông tin dành cho người chấm.
            </p>
          </div>
          <div className="adult-tabs" aria-label="Khu vực người lớn">
            <button
              aria-pressed={adultTab === "family"}
              onClick={() => setAdultTab("family")}
            >
              Gia đình
            </button>
            <button
              aria-pressed={adultTab === "technical"}
              onClick={() => setAdultTab("technical")}
            >
              Kiểm tra kỹ thuật
            </button>
          </div>
          <div className="adult-grid" hidden={adultTab !== "family"}>
            <div>
              <label className="field-label">
                Ngôn ngữ của câu chuyện
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value)}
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
                  checked={sound}
                  onChange={(e) => setSound(e.target.checked)}
                />
                <span className="toggle-track" />
                Bật lời hướng dẫn
              </label>
              <label className="toggle" style={{ marginBottom: 18 }}>
                <input
                  type="checkbox"
                  checked={characterVoice}
                  onChange={(e) => {
                    setCharacterVoice(e.target.checked);
                    save("firefly-character-voice", e.target.checked);
                  }}
                />
                <span className="toggle-track" />
                Nghe bằng giọng người bạn đồng hành
              </label>
              <p className="small-note">
                <a href="/voices.html" target="_blank" rel="noreferrer">
                  Nghe thử năm giọng nhân vật
                </a>
              </p>
              {health?.admin_token_required && (
                <label className="field-label">
                  Mã truy cập người lớn
                  <input
                    type="password"
                    value={token}
                    autoComplete="off"
                    onChange={(e) => setToken(e.target.value)}
                  />
                  <small>Mã chỉ giữ trong phiên đang mở.</small>
                </label>
              )}
              <label className="upload-box">
                <Upload size={27} />
                <strong>
                  {uploading ? "Đang thêm ảnh…" : "Thêm ảnh của bé"}
                </strong>
                <span>JPEG, PNG hoặc WebP · tối đa 10 MB/ảnh</span>
                <input
                  type="file"
                  aria-label="Thêm ảnh của bé"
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
              <p className="small-note">
                Ảnh được lưu trên máy chạy ứng dụng và gửi đến nhà cung cấp AI
                khi tạo truyện ở chế độ live. Nên dùng ảnh con vật, tránh ảnh
                chứa thông tin cá nhân.
              </p>
              {health?.mode === "demo" && (
                <p className="fixture-notice">
                  Đang ở bản mẫu: ảnh tùy ý cần chế độ live. Không có cuộc gọi
                  API trả phí trong bản mẫu.
                </p>
              )}
            </div>
            <div>
              <p className="field-label">Chọn ảnh để tạo tự động</p>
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
                  ? "Mở sách mẫu đã chuẩn bị"
                  : `Tạo ${selected.length || ""} cuốn sách`}
                <ArrowRight size={17} />
              </button>
              <p className="small-note">
                Mỗi ảnh chạy độc lập. Một ảnh lỗi không dừng cả nhóm.
              </p>
            </div>
          </div>
          <div hidden={adultTab !== "technical"}>
            {book && (
              <button
                className="button secondary"
                onClick={() => {
                  setAdult(false);
                  setInspect(true);
                }}
              >
                Xem bằng chứng cuốn sách đang mở
              </button>
            )}
            <details className="technical-details" open>
              <summary>Cấu hình và tình trạng hệ thống</summary>
              <p>
                Chế độ: <strong>{health?.mode}</strong> · OpenAI:{" "}
                {health?.openai_configured
                  ? "đã đặt biến môi trường"
                  : "chưa đặt key trong .env"}
              </p>
              <p>
                Key được đọc ở backend. Cấu hình hiện tại không chứng minh một
                lần chạy AI thành công.
              </p>
              <pre>{JSON.stringify(settings, null, 2)}</pre>
              {job && (
                <>
                  <p>Tiến trình gần nhất (thông tin kỹ thuật):</p>
                  <pre>{JSON.stringify(job, null, 2)}</pre>
                </>
              )}
            </details>
          </div>
        </Modal>
      )}
      {inspect && book && (
        <Modal
          title="Thông tin cuốn sách"
          onClose={() => setInspect(false)}
          wide
        >
          <div className="adult-header">
            <ShieldCheck size={27} />
            <h2>{book.stories[locale]?.title}</h2>
            <p>{book.result.provenance}</p>
          </div>
          {book.result.mode === "demo" && (
            <p className="fixture-notice">
              Đây là cốt truyện soạn sẵn và giọng đọc lưu trước. Nguồn giọng
              đọc: {book.audio.provider}.
              {book.character_audio
                ? " Có bản đọc nhân vật riêng."
                : " Cuốn này dùng bản đọc mẫu cố định."}
              Đây không phải kết quả nhận diện ảnh hoặc sinh truyện AI mới.
            </p>
          )}
          {presentationFor(book) && (
            <p className="fixture-notice">
              Mỹ thuật R2 do ImageGen tạo lúc phát triển: cảnh đầy đủ ở trang
              4/6; các trang khác là chân dung biểu cảm. Hoạt cảnh Pip gồm bốn
              frame siết vòng dây, không phải lip-sync hay bằng chứng sinh nhân
              vật tự động từ ảnh.
            </p>
          )}
          <div className="quality-grid">
            <div>
              <small>Nhận diện</small>
              <strong>
                {book.result.scan.species} · {book.result.scan.color}
              </strong>
              <span>
                {book.result.mode === "demo"
                  ? "Nhãn mẫu theo SHA, không phải dự đoán"
                  : `Độ tin cậy tự báo cáo ${Math.round(book.result.scan.confidence * 100)}%`}
              </span>
            </div>
            <div>
              <small>Cấu trúc</small>
              <strong>8 trang · 2 nhân vật</strong>
              <span>
                {new Set(book.stories.en.pages.map((p) => p.area_id)).size} khu
                vực trong hành trình
              </span>
            </div>
            <div>
              <small>Ngôn ngữ & âm thanh</small>
              <strong>
                {Object.keys(book.stories).length} bản truyện ·{" "}
                {
                  new Set(
                    book.audio.pages
                      .filter((p) => p.file)
                      .map((p) => p.language),
                  ).size
                }{" "}
                bản đọc
              </strong>
              <span>{book.audio.provider}</span>
            </div>
          </div>
          <details className="technical-details" open>
            <summary>Kiểm tra, sửa lỗi và đối chiếu</summary>
            {pendingBonuses.length ? (
              <p>Cần kiểm tra thêm: {pendingBonuses.join(", ")}</p>
            ) : null}
            {Object.keys(book.quality).length ? (
              Object.entries(book.quality).map(([lang, q]) => (
                <p key={lang}>
                  <strong>{lang}</strong> ·{" "}
                  {q.passed ? "Đạt kiểm tra" : "Chưa đạt"} · {q.repairs} lần sửa
                  ·{" "}
                  <a
                    href={book.files_url + `quality/${lang}/result.json`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Xem báo cáo
                  </a>
                </p>
              ))
            ) : (
              <p>Bản mẫu chưa chạy vòng đánh giá ngữ nghĩa bằng LLM.</p>
            )}
            {Object.entries(book.back_translations).map(([lang, b]) => (
              <p key={lang}>
                Dịch ngược {lang}: {b.differences.length} khác biệt được ghi
                nhận ·{" "}
                <a
                  href={book.files_url + `back-translation/${lang}.json`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Xem đối chiếu
                </a>
              </p>
            ))}
            <p>
              Timestamp:{" "}
              {[...new Set(book.audio.pages.map((p) => p.timing_source))].join(
                ", ",
              )}
              . Không chia đều thời lượng để giả lập karaoke.
            </p>
          </details>
          <div className="artifact-links">
            {book.result.timing_file ? (
              <a
                href={book.files_url + book.result.timing_file}
                target="_blank"
                rel="noreferrer"
              >
                Báo cáo mốc từng từ
              </a>
            ) : null}
            {book.result.animation_file && (
              <a
                href={book.files_url + book.result.animation_file}
                target="_blank"
                rel="noreferrer"
              >
                Hoạt cảnh của pipeline
              </a>
            )}
            <a
              href={book.files_url + "scan.json"}
              target="_blank"
              rel="noreferrer"
            >
              Scan JSON
            </a>
            <a
              href={book.files_url + "illustration-prompts.json"}
              target="_blank"
              rel="noreferrer"
            >
              8 prompt minh họa
            </a>
            <a
              href={book.files_url + "audio-manifest.json"}
              target="_blank"
              rel="noreferrer"
            >
              Audio manifest
            </a>
            <a
              href={book.files_url + "events.jsonl"}
              target="_blank"
              rel="noreferrer"
            >
              Log các bước
            </a>
            <a
              href={book.files_url + "viewer.html"}
              target="_blank"
              rel="noreferrer"
            >
              Trình đọc độc lập
            </a>
            <a
              className="button primary"
              href={"/api/books/" + book.id + "/download"}
            >
              <Download size={17} />
              Tải bộ kết quả ZIP
            </a>
          </div>
        </Modal>
      )}
      {completed && book && (
        <Modal title="Một bông hoa vừa nở" onClose={() => setCompleted(false)}>
          <div className="completion-art">
            <Flower2 size={93} />
            <img
              src={
                activeFriend.id === "bobo"
                  ? "/art/r3/bobo-8.webp"
                  : friendSprite(activeFriend.id, true)
              }
              alt={activeFriend.name}
            />
            <Sparkles size={26} />
          </div>
          <div className="completion-copy">
            <h2>Một bông hoa vừa nở vì bé!</h2>
            <p>
              Câu chuyện của hai người bạn đã có một góc nhỏ trong khu vườn của
              mình.
            </p>
            <button
              className="button primary"
              onClick={() => {
                setCompleted(false);
                setView("shelf");
                setBook(null);
                window.scrollTo({ top: 0 });
              }}
            >
              Ghé khu vườn kỷ niệm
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
              Gặp thêm một người bạn
              <ArrowRight size={16} />
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
