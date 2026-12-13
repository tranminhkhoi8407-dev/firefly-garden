import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Square, Volume2 } from "lucide-react";
import { friendSprite, sceneBackdrop } from "./presentation";
import { storybookCopy } from "./storybookCopy";
import { AREA_BACKDROP } from "./StoryScene";
import { LANGUAGES } from "./shared";
import type { Book, Clip, LocaleCode, World } from "./types";
import { excerpt, vocabulary } from "./vocabulary";

type Props = {
  book: Book;
  world: World | null;
  locale: string;
  onListen?: () => void;
  suspended?: boolean;
};

export default function VocabularyGarden({
  book,
  world,
  locale,
  onListen,
  suspended,
}: Props) {
  const language =
    LANGUAGES.find(([code]) => code === locale && book.stories[code])?.[0] ||
    LANGUAGES.find(([code]) => book.stories[code])?.[0] ||
    "vi";
  const source = book.stories[language];
  const copy = storybookCopy(language);
  const words = useMemo(
    () => (source ? vocabulary(source, language) : []),
    [source, language],
  );
  const available = LANGUAGES.filter(([code]) => Boolean(book.stories[code]));
  const [compare, setCompare] = useState<LocaleCode | "">("");
  const [active, setActive] = useState("");
  const [error, setError] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const request = useRef(0);
  const bounds = useRef<{ start: number; end: number } | null>(null);

  function stop() {
    request.current++;
    audio.current?.pause();
    bounds.current = null;
    setActive("");
  }

  useEffect(() => {
    const player = audio.current;
    return () => {
      request.current++;
      player?.pause();
    };
  }, []);
  useEffect(() => {
    if (suspended) stop();
  }, [suspended]);

  function play(id: string, clip: Clip, range: ReturnType<typeof excerpt>) {
    if (!audio.current || suspended) return;
    const wasActive = active === id;
    stop();
    setError(false);
    if (wasActive) return;
    onListen?.();
    const player = audio.current;
    const attempt = request.current;
    bounds.current = range;
    player.src = book.files_url + clip.file;
    setActive(id);
    void player.play().catch(() => {
      if (attempt !== request.current) return;
      stop();
      setError(true);
    });
  }

  const cast = [source?.main_id, source?.supporting_id].flatMap((id) => {
    const character = world?.characters.find((entry) => entry.id === id);
    return character ? [character] : [];
  });
  const otherLanguages = available.filter(([code]) => code !== language);
  const translated = otherLanguages.some(([code]) => code === compare)
    ? compare
    : "";

  return (
    <div className="learning-panel vocabulary-garden">
      {words.length > 0 ? (
        <>
          {otherLanguages.length > 0 && (
            <label className="vocab-compare">
              {copy.compare}
              <select
                value={translated}
                onChange={(event) =>
                  setCompare(event.target.value as LocaleCode | "")
                }
              >
                <option value="">{copy.sameLanguage}</option>
                {otherLanguages.map(([code, label]) => (
                  <option value={code} key={code}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="vocab-cards">
            {words.map((item) => {
              const clip = book.audio?.pages.find(
                (entry) =>
                  entry.language === language && entry.page === item.page,
              );
              const range = clip && excerpt(clip, item.indices);
              const illustration = book.result.illustrations?.[item.page];
              const backdrop = AREA_BACKDROP[item.area];
              const image = illustration
                ? book.files_url + illustration
                : backdrop
                  ? sceneBackdrop(backdrop)
                  : "/art/r3/terrain-768.webp";
              return (
                <article className="vocab-card" key={item.id}>
                  <img src={image} alt="" loading="lazy" />
                  <div className="vocab-card-copy">
                    <h3 lang={language}>{item.spokenWord}</h3>
                    <p lang={language}>{item.words[language][1]}</p>
                    {translated && (
                      <p className="vocab-translation" lang={translated}>
                        {item.words[translated][0]}
                      </p>
                    )}
                    {clip?.file && (
                      <button
                        className="vocab-play"
                        type="button"
                        aria-pressed={active === item.id}
                        onClick={() => play(item.id, clip, range || null)}
                      >
                        {active === item.id ? (
                          <Square size={15} />
                        ) : (
                          <Volume2 size={17} />
                        )}
                        {active === item.id
                          ? copy.stopAudio
                          : range
                            ? copy.hearInStory
                            : copy.hearPage}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <p>{copy.noWords}</p>
      )}
      {error && <p role="status">{copy.audioUnavailable}</p>}
      {cast.length > 0 && (
        <details className="vocab-details">
          <summary>
            <BookOpen size={17} /> {copy.meetAgain}
          </summary>
          <div className="vocab-cast">
            {cast.map((actor) => {
              const localized = actor.locales[language] || actor.locales.vi;
              const portrait =
                actor.id === source?.main_id
                  ? book.files_url + book.result.character_file
                  : book.result.supporting_character_file
                    ? book.files_url + book.result.supporting_character_file
                    : friendSprite(actor.id);
              return (
                <div key={actor.id}>
                  <img
                    src={portrait}
                    alt=""
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.hidden = true;
                    }}
                  />
                  <p lang={language}>
                    <strong>{localized?.name || actor.given_name}</strong>
                    {localized?.slogan && <span>“{localized.slogan}”</span>}
                  </p>
                </div>
              );
            })}
          </div>
        </details>
      )}
      {words.length > 0 && available.length > 1 && (
        <details className="vocab-details">
          <summary>{copy.allLanguages}</summary>
          <dl className="vocab-language-list">
            {words.map((item) => (
              <div className="vocab-language-row" key={item.id}>
                <dt lang={language}>{item.spokenWord}</dt>
                {otherLanguages.map(([code, label]) => (
                  <dd key={code}>
                    <span>{label}</span>{" "}
                    <strong lang={code}>{item.words[code][0]}</strong>
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </details>
      )}
      <audio
        ref={audio}
        data-vocab=""
        preload="none"
        onLoadedMetadata={(event) => {
          if (bounds.current)
            event.currentTarget.currentTime = bounds.current.start;
        }}
        onTimeUpdate={(event) => {
          if (
            bounds.current &&
            event.currentTarget.currentTime >= bounds.current.end
          )
            stop();
        }}
        onEnded={stop}
      />
    </div>
  );
}
