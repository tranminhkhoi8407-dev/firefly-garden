import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import { FRIENDS, save, stored } from "./shared";
import type { Book, World } from "./types";
import StoryScene from "./StoryScene";

export default function Reader({
  book,
  world,
  locale,
  onExit,
  onComplete,
  onInspect,
  onError,
  characterVoice = true,
  suspended = false,
}: {
  book: Book;
  world: World | null;
  locale: string;
  onExit: () => void;
  onComplete: () => void;
  onInspect: () => void;
  onError: (message: string) => void;
  characterVoice?: boolean;
  suspended?: boolean;
}) {
  const [page, setPage] = useState(0),
    [playing, setPlaying] = useState(false),
    [word, setWord] = useState(-1),
    [auto, setAuto] = useState(true),
    [loading, setLoading] = useState(false),
    [mediaError, setMediaError] = useState(""),
    [guide, setGuide] = useState(!stored("firefly-listened", false));
  const [performanceCue, setPerformanceCue] = useState(0);
  const audio = useRef<HTMLAudioElement>(null),
    pendingPlay = useRef(false),
    utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const attempt = useRef(0),
    blocked = useRef(suspended);
  blocked.current = suspended;
  const storyLocale = book.stories[locale]
    ? locale
    : book.stories.vi
      ? "vi"
      : Object.keys(book.stories)[0];
  const story = book.stories[storyLocale],
    current = story.pages[page],
    clip = (
      characterVoice ? book.character_audio || book.audio : book.audio
    ).pages.find((c) => c.language === storyLocale && c.page === page + 1);
  const friend = FRIENDS.find((f) => f.id === story.main_id) || FRIENDS[0];
  const file = (path: string) => book.files_url + path;
  const area = (id: string) =>
    world?.areas.find((a) => a.id === id)?.locales[storyLocale]?.name ||
    id.replaceAll("_", " ");
  function stop() {
    attempt.current += 1;
    audio.current?.pause();
    if (utterance.current) utterance.current.onend = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlaying(false);
    setLoading(false);
    pendingPlay.current = false;
  }
  function ended() {
    if (blocked.current) return;
    setPlaying(false);
    setWord(-1);
    if (auto && page < story.pages.length - 1) {
      pendingPlay.current = true;
      setPage((p) => p + 1);
    } else if (page === story.pages.length - 1) onComplete();
  }
  function play(force = false, reload = false) {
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
                ? "Thiết bị đang chờ bé chạm nút nghe. Mình thử lại nhé."
                : "Giọng kể chưa tải được. Kiểm tra kết nối rồi thử tải lại; bé vẫn có thể đọc và chuyển trang.",
            );
        });
    } else if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(
        current.segments.map((s) => s.text).join(" "),
      );
      u.lang = { vi: "vi-VN", en: "en-US" }[storyLocale] || storyLocale;
      u.rate = 0.85;
      u.onend = () => {
        if (attempt.current === request) ended();
      };
      u.onerror = () => {
        if (attempt.current === request) setPlaying(false);
      };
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
    attempt.current += 1;
    element?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    window.scrollTo({ top: 0, behavior: "instant" });
    setPlaying(false);
    setWord(-1);
    setMediaError("");
    setLoading(false);
    if (pendingPlay.current) {
      pendingPlay.current = false;
      const t = setTimeout(() => {
        if (!blocked.current) play(true);
      }, 100);
      return () => {
        clearTimeout(t);
        attempt.current += 1;
        element?.pause();
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      };
    }
    return () => {
      attempt.current += 1;
      element?.pause();
      if (utterance.current) utterance.current.onend = null;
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
        <span lang={storyLocale}>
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
        <div className="picture-page integrated-picture">
          <StoryScene
            key={book.id + ":" + current.number + ":" + storyLocale}
            book={book}
            current={current}
            playing={playing}
            cue={performanceCue}
            suspended={suspended}
            name={
              world?.characters.find((c) => c.id === story.main_id)?.locales[
                storyLocale
              ]?.name || friend.name
            }
          />
          <div className="location-label" lang={storyLocale}>
            <MapPin size={16} />
            {area(current.area_id)}
          </div>
        </div>
        <div className="text-page">
          <h1 lang={storyLocale}>
            {page === 0 ? story.title : area(current.area_id)}
          </h1>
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
          <div className="story-prose" lang={storyLocale}>
            {current.segments.map((segment) => (
              <p
                className={segment.speaker === "narrator" ? "" : "dialogue"}
                key={segment.id}
                data-segment-id={segment.id}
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
        </div>
      </div>
      {mediaError && (
        <div className="audio-recovery" role="alert">
          <p>{mediaError}</p>
          <button
            className="button secondary"
            onClick={() => {
              stop();
              play(true, true);
            }}
          >
            Tải lại giọng kể
          </button>
        </div>
      )}
      <div className="reader-controls" aria-label="Điều khiển nghe truyện">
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
            aria-label={playing || loading ? "Tạm dừng" : "Nghe kể chuyện"}
            aria-busy={loading}
            onClick={() => play()}
          >
            {playing || loading ? (
              <Pause size={22} fill="currentColor" />
            ) : (
              <Play size={22} fill="currentColor" />
            )}
            {loading ? "Đang tải…" : playing ? "Tạm dừng" : "Nghe kể chuyện"}
          </button>
          <button
            className="icon-button replay-button"
            aria-label="Nghe lại trang"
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
            <span lang={storyLocale}>{area(id)}</span>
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
          setMediaError(
            "Giọng kể chưa tải được. Kiểm tra kết nối rồi thử tải lại; bé vẫn có thể đọc và chuyển trang.",
          );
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
