import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Flower2,
  Heart,
  Leaf,
  Sparkles,
} from "lucide-react";
import { StoryCards } from "./Home";
import { getUi } from "./i18n";
import { storybookCopy } from "./storybookCopy";
import type { LibraryBook } from "./types";

const speciesList = ["rabbit", "cat", "dog", "duck", "turtle"] as const;
const xpPerLevel = 10;
const speciesByFriend: Record<string, string> = {
  mimi: "rabbit",
  nori: "cat",
  bobo: "dog",
  lulu: "duck",
  tilo: "turtle",
};

type Props = {
  books: LibraryBook[];
  personalIds: ReadonlySet<string>;
  lastBook: string;
  progress: Record<string, number>;
  favorites: string[];
  flowers: string[];
  sparks: number;
  locale: string;
  onBack: () => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
  onFavorite: (id: string) => void;
};

export default function Bookshelf(p: Props) {
  const ui = getUi(p.locale);
  const copy = storybookCopy(p.locale);
  const [collection, setCollection] = useState<"mine" | "prepared">("mine");
  const [species, setSpecies] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  // An open dev server may still serve the earlier library schema until restarted.
  const isPersonal = (book: LibraryBook) =>
    book.collection
      ? book.collection === "personal"
      : book.id.startsWith("book-") && Boolean(book.character_name);
  const personal = p.books.filter(
    (book) => isPersonal(book) && p.personalIds.has(book.id),
  );
  const prepared = p.books.filter((book) => !isPersonal(book));
  const available = collection === "mine" ? personal : prepared;
  const visible = available.filter(
    (book) =>
      (!species ||
        (book.species || speciesByFriend[book.main_id]) === species ||
        book.id.includes("festival-all-stars")) &&
      (!favoritesOnly || p.favorites.includes(book.id)),
  );
  const resume =
    collection === "mine" && !species && !favoritesOnly
      ? visible.find(
          (book) => book.id === p.lastBook && !p.flowers.includes(book.id),
        ) ||
        visible.find(
          (book) =>
            Object.hasOwn(p.progress, book.id) && !p.flowers.includes(book.id),
        )
      : undefined;
  const cards = visible.filter((book) => book.id !== resume?.id);
  const groups = new Map<string, LibraryBook[]>();
  if (collection === "mine") {
    for (const book of visible) {
      const key = book.friend_key || book.id;
      const group = groups.get(key) || [];
      group.push(book);
      groups.set(key, group);
    }
  }
  const titleFor = (book: LibraryBook) =>
    book.titles?.[p.locale] || book.titles?.vi || book.title;
  const grid = (books: LibraryBook[]) => (
    <StoryCards
      books={books}
      locale={p.locale}
      progress={p.progress}
      favorites={p.favorites}
      completedIds={p.flowers}
      onToggleFavorite={p.onFavorite}
      onOpen={p.onOpen}
    />
  );

  return (
    <main className="section shelf-page">
      <button className="text-button" onClick={p.onBack}>
        <ArrowLeft size={17} /> {ui.shelfBack}
      </button>
      <div className="shelf-heading shelf-overview">
        <h1>{copy.shelf}</h1>
        {(collection === "prepared" || personal.length > 0) && (
          <button className="garden-scan-cta" onClick={p.onCreate}>
            <Camera size={19} /> {copy.choosePhoto}
          </button>
        )}
      </div>
      <div className="shelf-collections" role="group" aria-label={copy.shelf}>
        {(["mine", "prepared"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={collection === value}
            onClick={() => {
              setCollection(value);
              setSpecies("");
              setFavoritesOnly(false);
            }}
          >
            {value === "mine" ? <Flower2 size={18} /> : <BookOpen size={18} />}
            {copy[value]}
          </button>
        ))}
      </div>
      {collection === "mine" && !personal.length ? (
        <section className="shelf-first-book">
          <img src="/art/r3/mimi-1.webp" alt="" />
          <div>
            <h2>{copy.firstBook}</h2>
            <p>{copy.firstBookNote}</p>
            <div className="shelf-first-actions">
              <button className="garden-scan-cta" onClick={p.onCreate}>
                <Camera size={18} /> {copy.choosePhoto}
              </button>
              <button
                className="text-button"
                onClick={() => setCollection("prepared")}
              >
                {copy.prepared} <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          {resume && (
            <section className="shelf-continue" data-book-id={resume.id}>
              <img src={resume.image} alt="" />
              <div>
                <h2>{titleFor(resume)}</h2>
                {Object.hasOwn(p.progress, resume.id) && (
                  <p>{ui.shelfResumePage(p.progress[resume.id] + 1)}</p>
                )}
                <button
                  className="button primary"
                  onClick={() => p.onOpen(resume.id)}
                >
                  <BookOpen size={19} />{" "}
                  {Object.hasOwn(p.progress, resume.id)
                    ? copy.readOn
                    : copy.readNow}
                </button>
              </div>
            </section>
          )}
          {available.length > 0 && (
            <div
              className="shelf-filters"
              role="group"
              aria-label={ui.shelfFilterAll}
            >
              <button
                className={
                  "filter-chip " + (!species && !favoritesOnly ? "active" : "")
                }
                onClick={() => {
                  setSpecies("");
                  setFavoritesOnly(false);
                }}
              >
                {ui.shelfFilterAll}
              </button>
              {speciesList.map((animal) => (
                <button
                  key={animal}
                  className={
                    "filter-chip " + (species === animal ? "active" : "")
                  }
                  aria-pressed={species === animal}
                  onClick={() => setSpecies(species === animal ? "" : animal)}
                >
                  {ui.shelfSpecies[animal]}
                </button>
              ))}
              <button
                className={"filter-chip " + (favoritesOnly ? "active" : "")}
                aria-pressed={favoritesOnly}
                onClick={() => setFavoritesOnly(!favoritesOnly)}
              >
                <Heart size={15} /> {ui.shelfFavoritesOnly}
              </button>
            </div>
          )}
          {cards.length > 0 &&
            (collection === "prepared" ? (
              grid(cards)
            ) : (
              <div className="shelf-pet-groups">
                {/* Single adventures share one grid. Recurring friends earn their own shelf. */}
                {cards.some(
                  (item) =>
                    groups.get(item.friend_key || item.id)?.length === 1,
                ) &&
                  grid(
                    cards.filter(
                      (item) =>
                        groups.get(item.friend_key || item.id)?.length === 1,
                    ),
                  )}
                {Array.from(groups, ([key, books]) => {
                  const adventures = books.filter(
                    (book) => book.id !== resume?.id,
                  );
                  return (
                    books.length > 1 &&
                    adventures.length > 0 && (
                      <section key={key} className="shelf-pet">
                        <div className="shelf-pet-portrait">
                          <img src={books[0].image} alt="" loading="lazy" />
                          <h2>
                            {books[0].character_name || titleFor(books[0])}
                          </h2>
                        </div>
                        <ul className="shelf-pet-adventures">
                          {adventures.map((book) => {
                            const favorite = p.favorites.includes(book.id);
                            return (
                              <li key={book.id}>
                                <button
                                  className="shelf-pet-book"
                                  type="button"
                                  data-book-id={book.id}
                                  onClick={() => p.onOpen(book.id)}
                                >
                                  <span>
                                    <strong>{titleFor(book)}</strong>
                                    {p.flowers.includes(book.id) ? (
                                      <small>{ui.shelfCompletedBadge}</small>
                                    ) : (
                                      Object.hasOwn(p.progress, book.id) && (
                                        <small>
                                          {ui.shelfResumePage(
                                            p.progress[book.id] + 1,
                                          )}
                                        </small>
                                      )
                                    )}
                                  </span>
                                  <ArrowRight size={18} />
                                </button>
                                <button
                                  className="shelf-pet-favorite"
                                  type="button"
                                  aria-pressed={favorite}
                                  aria-label={
                                    favorite
                                      ? ui.shelfFavRemove
                                      : ui.shelfFavAdd
                                  }
                                  onClick={() => p.onFavorite(book.id)}
                                >
                                  <Heart
                                    size={18}
                                    fill={favorite ? "currentColor" : "none"}
                                  />
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    )
                  );
                })}
              </div>
            ))}
          {!visible.length && (
            <div className="empty-state">
              <p>{ui.shelfEmptyTitle}</p>
              {(species || favoritesOnly) && (
                <button
                  className="button light"
                  onClick={() => {
                    setSpecies("");
                    setFavoritesOnly(false);
                  }}
                >
                  {ui.shelfFilterAll}
                </button>
              )}
            </div>
          )}
        </>
      )}
      <section className="memory-garden">
        <div className="memory-heading">
          <h2>
            <Leaf size={19} /> {ui.shelfMemoryGarden}
          </h2>
          <div className="memory-xp">
            <div className="memory-xp-caption">
              <strong>
                <Sparkles size={15} aria-hidden="true" />{" "}
                {ui.sparkLabel(p.sparks)}
              </strong>
              <small>
                {copy.xpLevel(Math.floor(p.sparks / xpPerLevel) + 1)}
              </small>
            </div>
            <progress
              max={xpPerLevel}
              value={p.sparks % xpPerLevel}
              aria-label={copy.xpProgress}
            />
          </div>
        </div>
        {p.flowers.length > 0 ? (
          <>
            <p className="memory-garden-count">
              {ui.shelfMemoryHint(p.flowers.length)}
            </p>
            <div className="memory-flowers">
              {p.flowers.map((id) => {
                const book = p.books.find((entry) => entry.id === id);
                return (
                  book && (
                    <button
                      className="memory-flower"
                      key={id}
                      onClick={() => p.onOpen(id)}
                    >
                      <Flower2 size={40} />
                      <small>{titleFor(book)}</small>
                    </button>
                  )
                );
              })}
            </div>
          </>
        ) : (
          <p>{ui.shelfMemoryEmpty}</p>
        )}
      </section>
    </main>
  );
}
