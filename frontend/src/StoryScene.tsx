import { useEffect, useState } from "react";
import { Pause, RotateCcw } from "lucide-react";
import { presentationFor, sprite } from "./presentation";
import type { Book, Page } from "./types";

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
}: {
  book: Book;
  current: Page;
  playing: boolean;
  cue: number;
  suspended: boolean;
  name: string;
}) {
  const reduced = useReducedMotion();
  const registered = presentationFor(book);
  const full = !!registered && [4, 6].includes(current.number);
  const action = !!registered && current.number === 6;
  const [frame, setFrame] = useState(3),
    [active, setActive] = useState(false),
    [manual, setManual] = useState(false),
    [failed, setFailed] = useState(false);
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
  const fallbackPoses: Record<number, [number, number]> = {
    1: [2, 2],
    2: [8, 1],
    3: [3, 3],
    5: [6, 6],
    7: [1, 1],
    8: [8, 8],
  };
  const poses = fallbackPoses[current.number] || [1, 1];
  const illustration = book.result.illustrations[String(current.number)];
  return (
    <div
      className="story-artwork"
      data-presentation={registered || "runtime"}
      data-performance={action ? "four-frame" : "context-pose"}
    >
      {full && !failed ? (
        <div
          className={`story-stage page-${current.number}`}
          role="img"
          aria-label={
            current.number === 4
              ? "Bobo và Pip suy nghĩ bên dây leo rơi. Ruy băng coral ngoài tầm với trên phiến đá qua khoảng suối nông; chuông ở trên bờ."
              : "Pip siết vòng dây leo quanh ruy băng và chuông. Bobo nhìn xuống, chăm chú ủng hộ bạn."
          }
          onErrorCapture={() => setFailed(true)}
        >
          <Scenery />
          <span className="scene-shadow bobo-shadow" />
          <span className="scene-shadow pip-shadow" />
          <CharacterSprite
            eager
            name={current.number === 4 ? "bobo-5" : "bobo-support-1"}
            className="scene-bobo"
          />
          <CharacterSprite
            eager
            name={current.number === 4 ? "pip-5" : `pip-action-${frame + 1}`}
            className="scene-pip"
          />
          {current.number === 4 && (
            <>
              <span className="scene-shadow bell-shadow" />
              <img className="scene-ribbon" src={sprite("ribbon")} alt="" />
              <img className="scene-bell" src={sprite("bell")} alt="" />
            </>
          )}
        </div>
      ) : registered && !failed ? (
        <div
          className="portrait-stage"
          role="img"
          aria-label={`Biểu cảm Bobo và Pip: ${current.pose}. Chân dung theo ngữ cảnh, chưa phải minh họa đầy đủ của trang.`}
          onErrorCapture={() => setFailed(true)}
        >
          <CharacterSprite
            eager
            name={`bobo-${poses[0]}`}
            className="portrait-bobo"
          />
          <CharacterSprite
            eager
            name={`pip-${poses[1]}`}
            className="portrait-pip"
          />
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
        </div>
      )}
      <div className="art-caption">
        <span>
          {full && !failed
            ? ""
            : illustration && !registered
              ? "Minh họa của cuốn sách"
              : registered
                ? "Chân dung hai người bạn"
                : "Chân dung nhân vật"}
        </span>
        {action && !failed && (
          <button
            className="scene-action"
            disabled={reduced || suspended}
            aria-label={
              active ? "Tạm dừng hoạt cảnh" : "Xem lại động tác của Pip"
            }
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
              ? "Cảnh tĩnh"
              : active
                ? "Dừng động tác"
                : "Xem Pip thắt vòng"}
          </button>
        )}
      </div>
    </div>
  );
}
