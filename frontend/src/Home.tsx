import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Flower2,
  Headphones,
  Volume2,
  X,
} from "lucide-react";
import { FRIENDS } from "./shared";
import { CharacterSprite, Scenery } from "./StoryScene";
import type { LibraryBook } from "./types";

export function StoryCards({
  books,
  onOpen,
}: {
  books: LibraryBook[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className="story-grid">
      {books.map((book) => {
        const friend = FRIENDS.find((f) => f.id === book.main_id);
        const fixtureIdentity: Record<string, [string, string]> = {
          mimi: ["rabbit", "white"],
          nori: ["cat", "orange"],
          bobo: ["dog", "brown"],
        };
        const identity = fixtureIdentity[book.main_id];
        const useAuthoredCover =
          !!friend &&
          book.mode === "demo" &&
          book.id.startsWith("sample-") &&
          !!identity &&
          book.species === identity[0] &&
          book.color === identity[1];
        return (
          <button
            className="story-card"
            key={book.id}
            onClick={() => onOpen(book.id)}
          >
            <span className="story-cover">
              {useAuthoredCover ? (
                <CharacterSprite name={`${friend!.id}-1`} />
              ) : (
                <img
                  src={book.image}
                  alt="Nhân vật thực tế của cuốn sách"
                  loading="lazy"
                />
              )}
              <span className="cover-listen">
                <Headphones size={21} />
              </span>
            </span>
            <span className="story-details">
              <strong>{book.title}</strong>
              <span className="story-meta">
                <BookOpen size={16} />8 trang · 4 ngôn ngữ
                <ArrowRight size={18} />
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
type Props = {
  library: LibraryBook[];
  demo: boolean;
  demoReady?: string[];
  guide: boolean;
  onStart: () => void;
  onFriend: (id: string) => void;
  onOpen: (id: string) => void;
  onShelf: () => void;
  onAdult: () => void;
  onHideGuide: () => void;
};
export default function Home(p: Props) {
  const [attention, setAttention] = useState<string | null>(null);
  return (
    <main className="garden-home" id="friends">
      <div className="garden-world">
        <Scenery garden />
        <div className="garden-invitation-copy">
          <h1>Hôm nay, mình đi cùng ai?</h1>
          <p>Chạm vào một bạn nhỏ để mở truyện nhé.</p>
        </div>
        <div className="garden-actors" aria-label="Chọn một người bạn">
          {FRIENDS.map((friend) => (
            <button
              className={`garden-friend friend-${friend.id} ${attention === friend.id ? "attending" : ""}`}
              key={friend.id}
              aria-label={`Chọn ${friend.species} ${friend.name}`}
              aria-describedby={`ready-${friend.id}`}
              onPointerEnter={() => setAttention(friend.id)}
              onPointerLeave={() => setAttention(null)}
              onFocus={() => setAttention(friend.id)}
              onBlur={() => setAttention(null)}
              onClick={() => {
                setAttention(friend.id);
                p.onFriend(friend.id);
              }}
            >
              <span className="friend-ground-shadow" />
              <CharacterSprite
                eager
                name={`${friend.id}-${attention === friend.id ? 2 : 1}`}
              />
              <span className="garden-name">
                <strong>{friend.name}</strong>
                <small>
                  {friend.species} · {friend.value}
                </small>
              </span>
              <span className="sr-only" id={`ready-${friend.id}`}>
                {p.demo
                  ? p.demoReady?.includes(friend.id)
                    ? "Mở sách mẫu đã chuẩn bị"
                    : "Chưa có sách nghe offline; có thể chọn sách khác"
                  : "Tạo truyện theo ảnh đã chọn"}
              </span>
            </button>
          ))}
        </div>
        <button className="garden-books" onClick={p.onShelf}>
          <Flower2 size={22} />
          <span>Tủ sách & kỷ niệm</span>
          <ArrowRight size={18} />
        </button>
      </div>
      <button className="text-button" onClick={p.onStart}>
        <Volume2 size={18} /> Lời chào của Đom Đóm
      </button>
      {p.guide && (
        <div className="guide-hint">
          <Volume2 size={18} />
          Chạm vào người bạn mà bé muốn gặp nhé!
          <button
            className="icon-button"
            aria-label="Ẩn hướng dẫn"
            onClick={p.onHideGuide}
          >
            <X size={18} />
          </button>
        </div>
      )}
      {p.demo && (
        <p className="garden-demo-note">
          Đang khám phá những cuốn sách mẫu đã chuẩn bị.
        </p>
      )}
    </main>
  );
}
