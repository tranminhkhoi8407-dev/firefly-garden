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
import { api, Brand, FRIENDS, LANGUAGES, Modal, save, stored } from "./shared";
import type { Book, Health, Job, LibraryBook, Photo, World } from "./types";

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
  const [world, setWorld] = useState<World | null>(null),
    [health, setHealth] = useState<Health | null>(null),
    [photos, setPhotos] = useState<Photo[]>([]),
    [library, setLibrary] = useState<LibraryBook[]>([]);
  const [view, setView] = useState<"home" | "shelf" | "reader">("home"),
    [book, setBook] = useState<Book | null>(null),
    [locale, setLocale] = useState(stored("firefly-locale", "vi"));
  const [sound, setSound] = useState(stored("firefly-guidance-sound", false)),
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
  const starting = useRef(false),
    polling = useRef(false);
  const headers = () => ({
    "Content-Type": "application/json",
    ...(token ? { "X-Admin-Token": token } : {}),
  });
  async function refresh() {
    const [w, h, p, l] = await Promise.all([
      api<World>("/api/world"),
      api<Health>("/api/health"),
      api<Photo[]>("/api/photos"),
      api<LibraryBook[]>("/api/library"),
    ]);
    setWorld(w);
    setHealth(h);
    setPhotos(p);
    setLibrary(l);
  }
  useEffect(() => {
    void refresh().catch((e) => setError(String(e.message)));
  }, []);
  useEffect(() => {
    save("firefly-locale", locale);
  }, [locale]);
  useEffect(() => {
    save("firefly-guidance-sound", sound);
  }, [sound]);
  function say(text: string) {
    if (sound && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "vi-VN";
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    }
  }
  function friends() {
    setView("home");
    setGuide(true);
    setTimeout(
      () =>
        document
          .getElementById("friends")
          ?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
              .matches
              ? "instant"
              : "smooth",
            block: "start",
          }),
      50,
    );
    say("Chạm vào một người bạn nhé.");
  }
  function finishIntro() {
    setIntro(null);
    save("firefly-intro-seen", true);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    friends();
  }
  function start() {
    if (stored("firefly-intro-seen", false)) friends();
    else setIntro(0);
  }
  useEffect(() => {
    if (intro === null) return;
    say(INTRO[intro][1]);
    const t = setTimeout(() => {
      if (intro < 2) setIntro(intro + 1);
      else finishIntro();
    }, 6500);
    return () => {
      clearTimeout(t);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [intro, sound]);
  async function openBook(id: string) {
    setBusy(true);
    try {
      const b = await api<Book>("/api/books/" + id);
      setBook(b);
      setView("reader");
      setCompleted(false);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function makeBook(ids: string[]) {
    if (starting.current || !ids.length) return;
    starting.current = true;
    setGuide(false);
    setJobOpen(true);
    setBusy(true);
    try {
      const j = await api<Job>("/api/jobs", {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ photo_ids: ids }),
      });
      setJob(j);
      setAdult(false);
    } catch (e) {
      setError((e as Error).message);
      setJobOpen(false);
    } finally {
      setBusy(false);
      starting.current = false;
    }
  }
  function chooseFriend(id: string) {
    const photo = photos.find((p) => p.main_id === id && p.show_in_picker);
    if (photo) void makeBook([photo.id]);
    else
      setError(
        "Ảnh của bạn nhỏ đang được chuẩn bị. Bé thử một người bạn khác nhé.",
      );
  }
  useEffect(() => {
    if (!job || !["queued", "running"].includes(job.status)) return;
    const timer = setInterval(async () => {
      if (polling.current) return;
      polling.current = true;
      try {
        const next = await api<Job>("/api/jobs/" + job.id);
        setJob(next);
        if (next.status === "complete") {
          await refresh();
          const first = next.summary?.photos.find(
            (p) => p.status === "complete",
          );
          if (first) {
            setJobOpen(false);
            await openBook(first.id);
          }
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        polling.current = false;
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [job?.id, job?.status]);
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
  function adultOpen() {
    setAdult(true);
    void api<Record<string, unknown>>("/api/settings")
      .then(setSettings)
      .catch((e) => setError(e.message));
  }
  const activeFriend =
    FRIENDS.find((f) => f.id === book?.result.main_id) || FRIENDS[0];
  return (
    <>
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
            <button onClick={friends}>Những người bạn</button>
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
              aria-pressed={sound}
              onClick={() => setSound(!sound)}
            >
              {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </button>
            <span className="nav-divider" />
            <button
              className="icon-button adult-button"
              aria-label="Dành cho người lớn"
              onClick={adultOpen}
            >
              <Settings size={19} />
            </button>
          </div>
        </div>
      </header>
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
        />
      ) : view === "home" ? (
        <Home
          library={library}
          demo={health?.mode === "demo"}
          guide={guide}
          onStart={start}
          onFriend={chooseFriend}
          onOpen={(id) => void openBook(id)}
          onShelf={() => {
            setView("shelf");
            window.scrollTo({ top: 0 });
          }}
          onAdult={adultOpen}
          onHideGuide={() => setGuide(false)}
        />
      ) : (
        <main className="section shelf-page">
          <button className="text-button" onClick={() => setView("home")}>
            <ArrowLeft size={17} />
            Về khu vườn
          </button>
          <div className="shelf-heading">
            <p className="eyebrow">NHỮNG ĐIỀU ĐẸP MÌNH ĐÃ GẶP</p>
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
              <button className="button primary" onClick={start}>
                Chọn một người bạn
              </button>
            </div>
          )}
        </main>
      )}
      <footer className="site-footer">
        <Brand small />
        <p>Mỗi trang sách, một chút lớn khôn.</p>
        <span>
          Được tạo với sự tò mò và lòng tử tế <HeartMark />
        </span>
        <button onClick={() => setIntro(0)}>
          Ghé cổng vườn lần nữa
          <ArrowRight size={14} />
        </button>
      </footer>
      {busy && !jobOpen && (
        <div className="loading-pill" role="status">
          <LoaderCircle size={18} className="spin" />
          Đang mở cuốn sách…
        </div>
      )}
      {error && (
        <div className="toast" role="alert">
          <span>{error}</span>
          <button
            className="icon-button"
            aria-label="Đóng thông báo"
            onClick={() => setError("")}
          >
            <X size={18} />
          </button>
        </div>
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
        <Modal title="Đang tạo cuốn sách" onClose={() => setJobOpen(false)}>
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
            <p className="eyebrow">MỘT CHÚT ĐIỀU KỲ DIỆU ĐANG ĐẾN</p>
            <h2>
              {job?.status === "failed"
                ? "Khu vườn cần nghỉ một chút"
                : job?.photos[0]?.status === "skipped_unknown"
                  ? "Một người bạn mới lạ quá!"
                  : "Cuốn sách đang mở ra…"}
            </h2>
            <p>
              {job?.photos[0]?.status === "skipped_unknown"
                ? "Khu vườn hiện kể chuyện cùng thỏ, mèo, chó, vịt và rùa. Mình thử một người bạn khác nhé."
                : job?.error ||
                  "Bé ngồi thoải mái nhé. Khu vườn đang chuẩn bị câu chuyện của mình."}
            </p>
            <div className="job-status" role="status">
              {job &&
              ["failed", "interrupted", "complete"].includes(job.status) ? (
                <Leaf size={18} />
              ) : (
                <LoaderCircle size={18} className="spin" />
              )}
              <span>
                {job?.photos[0]?.step?.startsWith("translate_")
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
                  {p.error || ""}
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
          </div>
        </Modal>
      )}
      {adult && (
        <Modal title="Dành cho người lớn" onClose={() => setAdult(false)} wide>
          <div className="adult-header">
            <ShieldCheck size={28} />
            <p className="eyebrow">DÀNH CHO NGƯỜI LỚN</p>
            <h2>Cùng bé mở một thế giới nhỏ</h2>
            <p>
              Ảnh riêng, ngôn ngữ mặc định và thông tin dành cho người chấm.
            </p>
          </div>
          <div className="adult-grid">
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
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading}
                  onChange={(e) => void upload(e.target.files)}
                />
              </label>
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
                Tạo {selected.length || ""} cuốn sách
                <ArrowRight size={17} />
              </button>
              <p className="small-note">
                Mỗi ảnh chạy độc lập. Một ảnh lỗi không dừng cả nhóm.
              </p>
            </div>
          </div>
          <details className="technical-details">
            <summary>Cấu hình và tình trạng hệ thống</summary>
            <p>
              Chế độ: <strong>{health?.mode}</strong> · OpenAI:{" "}
              {health?.openai_configured
                ? "đã đặt biến môi trường"
                : "chưa đặt key trong .env"}
            </p>
            <p>
              Key được đọc ở backend. Cấu hình hiện tại không chứng minh một lần
              chạy AI thành công.
            </p>
            <pre>{JSON.stringify(settings, null, 2)}</pre>
          </details>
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
            <p className="eyebrow">BÊN TRONG CUỐN SÁCH</p>
            <h2>{book.stories[locale]?.title}</h2>
            <p>{book.result.provenance}</p>
          </div>
          {book.result.mode === "demo" && (
            <p className="fixture-notice">
              Đây là truyện soạn sẵn và audio eSpeak phục vụ kiểm tra trải
              nghiệm. Không dùng kết quả này để báo cáo độ chính xác AI hoặc
              chất lượng TTS thương mại.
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
              src={"/art/" + activeFriend.id + ".webp"}
              alt={activeFriend.name}
            />
            <Sparkles size={26} />
          </div>
          <div className="completion-copy">
            <p className="eyebrow">THÊM MỘT KỶ NIỆM ĐẸP</p>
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
    </>
  );
}
function HeartMark() {
  return <span className="heart-mark">♡</span>;
}
