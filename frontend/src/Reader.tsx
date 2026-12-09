import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flower2,
  Leaf,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import { FRIENDS, save, stored } from "./shared";
import type { Book, World } from "./types";

export default function Reader({
  book,
  world,
  locale,
  onExit,
  onComplete,
  onInspect,
  onError,
}: {
  book: Book;
  world: World | null;
  locale: string;
  onExit: () => void;
  onComplete: () => void;
  onInspect: () => void;
  onError: (message: string) => void;
}) {
  const [page, setPage] = useState(0),
    [playing, setPlaying] = useState(false),
    [word, setWord] = useState(-1),
    [auto, setAuto] = useState(true),
    [guide, setGuide] = useState(!stored("firefly-listened", false));
  const audio = useRef<HTMLAudioElement>(null),
    pendingPlay = useRef(false),
    utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const story = book.stories[locale] || book.stories.vi,
    current = story.pages[page],
    clip = book.audio.pages.find(
      (c) => c.language === locale && c.page === page + 1,
    );
  const friend = FRIENDS.find((f) => f.id === story.main_id) || FRIENDS[0];
  const file = (path: string) => book.files_url + path;
  const area = (id: string) =>
    world?.areas.find((a) => a.id === id)?.locales[locale]?.name ||
    id.replaceAll("_", " ");
  function stop() {
    audio.current?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlaying(false);
    pendingPlay.current = false;
  }
  function ended() {
    setPlaying(false);
    setWord(-1);
    if (auto && page < 7) {
      pendingPlay.current = true;
      setPage((p) => p + 1);
    } else if (page === 7) onComplete();
  }
  function play(force = false) {
    setGuide(false);
    save("firefly-listened", true);
    if (playing && !force) {
      stop();
      return;
    }
    if (clip?.file) {
      void audio.current
        ?.play()
        .then(() => setPlaying(true))
        .catch(() => onError("Chạm nút nghe thêm một lần để mở giọng kể nhé."));
    } else if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(
        current.segments.map((s) => s.text).join(" "),
      );
      u.lang = { vi: "vi-VN", en: "en-US" }[locale] || locale;
      u.rate = 0.85;
      u.onend = ended;
      u.onerror = () => setPlaying(false);
      utterance.current = u;
      window.speechSynthesis.speak(u);
      setPlaying(true);
    } else
      onError(
        "Thiết bị chưa có giọng đọc. Bé vẫn có thể cùng người lớn đọc truyện nhé.",
      );
  }
  useEffect(() => {
    const element = audio.current;
    element?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlaying(false);
    setWord(-1);
    if (pendingPlay.current) {
      pendingPlay.current = false;
      const t = setTimeout(() => play(true), 100);
      return () => clearTimeout(t);
    }
    return () => {
      element?.pause();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [book.id, page, locale]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        document.querySelector('[role="dialog"]') ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.key === "ArrowRight" && page < 7) {
        stop();
        setPage((p) => p + 1);
      }
      if (e.key === "ArrowLeft" && page > 0) {
        stop();
        setPage((p) => p - 1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [page]);
  let index = 0;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <main className="reader-page">
      <div className="reader-topline">
        <button
          className="text-button"
          onClick={() => {
            stop();
            onExit();
          }}
        >
          <ArrowLeft size={18} />
          Về khu vườn
        </button>
        <span>
          <BookOpen size={15} />
          {story.title}
        </span>
        <button
          className="text-button"
          aria-label="Xem cuốn sách"
          onClick={onInspect}
        >
          <ShieldCheck size={17} />
          <span className="desktop-only">Xem cuốn sách</span>
        </button>
      </div>
      <div className="book-layout">
        <div className={"picture-page " + friend.tone}>
          <span className="picture-kicker">
            <Leaf size={14} />
            MỘT CUỘC PHIÊU LƯU Ở KHU VƯỜN ĐOM ĐÓM
          </span>
          <div className="picture-scene">
            <span className="picture-sun" />
            <span className="picture-hill" />
            <span className="picture-hill second" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={"little-firefly firefly-" + i}>
                ✦
              </span>
            ))}
            <img
              className="book-character"
              key={book.id + page}
              src={file(
                book.result.illustrations[String(page + 1)] ||
                  (!reduced && book.result.animation_file
                    ? book.result.animation_file
                    : book.result.character_file),
              )}
              alt={
                world?.characters.find((c) => c.id === story.main_id)?.locales[
                  locale
                ]?.name || friend.name
              }
            />
            <span className="picture-grass">❧</span>
            <Flower2 className="picture-flower" size={50} />
          </div>
          <div className="location-label">
            <MapPin size={16} />
            {area(current.area_id)}
          </div>
        </div>
        <div className="text-page">
          <div className="page-heading">
            <span className="chapter-label">
              {
                {
                  beginning: "Mở đầu",
                  problem: "Một điều bất ngờ",
                  solution: "Cùng nhau tìm cách",
                  happy_ending: "Niềm vui nhỏ",
                }[current.part]
              }
            </span>
            <span className="page-counter">
              {page + 1}
              <small> / 8</small>
            </span>
          </div>
          <h1>{page === 0 ? story.title : area(current.area_id)}</h1>
          <div className="story-prose" aria-live="polite">
            {current.segments.map((segment) => (
              <p
                className={segment.speaker === "narrator" ? "" : "dialogue"}
                key={segment.id}
              >
                {segment.text.split(/\s+/).map((text) => {
                  const n = index++;
                  return (
                    <span
                      className={"read-word " + (word === n ? "active" : "")}
                      key={n}
                    >
                      {text}{" "}
                    </span>
                  );
                })}
              </p>
            ))}
          </div>
          <div className="page-bottom">
            <span className="tiny-star">✦</span>Mỗi bước nhỏ đều có bạn bên
            mình.
          </div>
        </div>
      </div>
      <div className="reader-controls">
        <button
          className="page-arrow"
          disabled={page === 0}
          aria-label="Trang trước"
          onClick={() => {
            stop();
            setPage((p) => p - 1);
          }}
        >
          <ChevronLeft size={25} />
        </button>
        <div className="listen-controls">
          {guide && (
            <div className="listen-hint">
              <Volume2 size={16} />
              Chạm để nghe câu chuyện của mình nhé!
            </div>
          )}
          <button
            className={
              "button primary listen-button " + (guide ? "guided" : "")
            }
            aria-label={playing ? "Tạm dừng" : "Nghe kể chuyện"}
            onClick={() => play()}
          >
            {playing ? (
              <Pause size={22} fill="currentColor" />
            ) : (
              <Play size={22} fill="currentColor" />
            )}
            {playing ? "Tạm dừng" : "Nghe kể chuyện"}
          </button>
          <button
            className="icon-button replay-button"
            aria-label="Nghe lại trang"
            onClick={() => {
              stop();
              if (audio.current) audio.current.currentTime = 0;
              play(true);
            }}
          >
            <RefreshCw size={19} />
          </button>
        </div>
        <button
          className="page-arrow"
          disabled={page === 7}
          aria-label="Trang sau"
          onClick={() => {
            stop();
            setPage((p) => p + 1);
          }}
        >
          <ChevronRight size={25} />
        </button>
      </div>
      <div className="reader-options">
        <div className="page-dots" aria-label="Chọn trang">
          {story.pages.map((p, i) => (
            <button
              aria-label={"Trang " + p.number}
              aria-current={i === page ? "page" : undefined}
              className={i === page ? "current" : i < page ? "visited" : ""}
              key={i}
              onClick={() => {
                stop();
                setPage(i);
              }}
            />
          ))}
        </div>
        <label className="toggle">
          <input
            type="checkbox"
            checked={auto}
            onChange={(e) => setAuto(e.target.checked)}
          />
          <span className="toggle-track" />
          Tự sang trang
        </label>
      </div>
      <div className="journey">
        <span>
          <Compass size={16} />
          Hành trình của hai bạn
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
            {area(id)}
          </span>
        ))}
      </div>
      <p className="reader-disclosure">
        Giọng kể được tạo bằng máy.
        {book.result.mode === "demo"
          ? " Đây là câu chuyện mẫu được soạn sẵn."
          : ""}
        {!clip?.file ? " Giọng đọc tùy thuộc thiết bị." : ""}
      </p>
      <audio
        ref={audio}
        src={clip?.file ? file(clip.file) : undefined}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={ended}
        onError={() => {
          setPlaying(false);
          onError("Giọng kể chưa tải được. Bé có thể thử nghe lại nhé.");
        }}
        onTimeUpdate={() =>
          setWord(
            clip?.words.find(
              (w) =>
                w.start <= (audio.current?.currentTime || 0) &&
                (audio.current?.currentTime || 0) < w.end,
            )?.index ?? -1,
          )
        }
      />
    </main>
  );
}
