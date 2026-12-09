import {
  ArrowRight,
  BookOpen,
  Camera,
  Flower2,
  Globe2,
  Headphones,
  Heart,
  Leaf,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { FRIENDS } from "./shared";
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
      {books.map((b) => {
        const f = FRIENDS.find((f) => f.id === b.main_id) || FRIENDS[0];
        return (
          <button
            className={"story-card " + f.tone}
            key={b.id}
            onClick={() => onOpen(b.id)}
          >
            <span className="story-cover">
              <span className="cover-sun" />
              <span className="cover-hill" />
              <img
                src={"/art/" + f.id + ".webp"}
                alt={f.species + " " + f.name}
                loading="lazy"
              />
              <span className="cover-badge">
                <BookOpen size={13} />8 trang nhỏ
              </span>
              <span className="cover-listen">
                <Headphones size={19} />
              </span>
            </span>
            <span className="story-details">
              <span className="story-tag">
                {f.value.toUpperCase()} & TÌNH BẠN
              </span>
              <strong>{b.title}</strong>
              <span className="story-meta">
                <span>
                  <Globe2 size={13} />4 ngôn ngữ
                </span>
                <span>
                  <Volume2 size={13} />
                  Có giọng kể
                </span>
                <ArrowRight size={17} />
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
  guide: boolean;
  onStart: () => void;
  onFriend: (id: string) => void;
  onOpen: (id: string) => void;
  onShelf: () => void;
  onAdult: () => void;
  onHideGuide: () => void;
};
export default function Home(p: Props) {
  return (
    <main>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-art" />
        <div className="hero-content">
          <p className="eyebrow">
            <span className="tiny-star">✦</span>MỘT BỨC ẢNH NHỎ. MỘT THẾ GIỚI
            DIỆU KỲ.
          </p>
          <h1 id="hero-title">
            Mỗi bạn nhỏ,
            <br />
            một <em>câu chuyện.</em>
          </h1>
          <p>
            Đưa một người bạn vào khu vườn.
            <br />
            Cùng mở cuốn sách, lắng nghe và lớn lên.
          </p>
          <div className="hero-actions">
            <button className="button primary" onClick={p.onStart}>
              <BookOpen size={21} />
              Cùng mở trang sách
              <ArrowRight size={18} />
            </button>
            <button
              className="text-button"
              onClick={() =>
                p.library.length ? p.onOpen(p.library[0].id) : p.onStart()
              }
            >
              <span className="round-play">
                <Play size={13} fill="currentColor" />
              </span>
              Nghe một câu chuyện
            </button>
          </div>
          <div className="hero-note">
            <ShieldCheck size={15} />
            Dành cho bé 5–7 tuổi<span>·</span>Một khu vườn an toàn để khám phá
          </div>
        </div>
        <div className="hero-sticker">
          <Headphones size={23} />
          <span>
            <strong>Những trang sách biết nói</strong>
            <small>Nghe bằng 4 ngôn ngữ</small>
          </span>
          <span>✧</span>
        </div>
        <span className="hero-star">✦</span>
      </section>
      <div className="promise-strip">
        <span>
          <Leaf size={18} />
          Mỗi người bạn, một điều tốt đẹp
        </span>
        <i />
        <span>
          <Globe2 size={18} />
          Bốn ngôn ngữ, chung một câu chuyện
        </span>
        <i />
        <span>
          <Headphones size={18} />
          Lắng nghe, tưởng tượng, khám phá
        </span>
      </div>
      <section className="section friends-section" id="friends">
        <div className="section-heading">
          <div>
            <p className="eyebrow">NHỮNG NGƯỜI BẠN TRONG VƯỜN</p>
            <h2>Hôm nay, mình đi cùng ai?</h2>
            <p>Chạm vào một bạn nhỏ. Cuộc phiêu lưu sẽ tự bắt đầu.</p>
          </div>
          <span className="handwritten">Mỗi bạn đều thật đặc biệt ↙</span>
        </div>
        {p.guide && (
          <div className="guide-hint">
            <Volume2 size={18} />
            Chạm vào người bạn mà bé muốn gặp nhé!
            <button
              className="icon-button"
              aria-label="Ẩn hướng dẫn"
              onClick={p.onHideGuide}
            >
              <X size={16} />
            </button>
          </div>
        )}
        <div className="friend-grid">
          {FRIENDS.map((f) => {
            const Icon = f.icon;
            return (
              <button
                className={
                  "friend-card " +
                  f.tone +
                  (p.guide && f.id === "mimi" ? " guided" : "")
                }
                key={f.id}
                onClick={() => p.onFriend(f.id)}
              >
                <span className="friend-value">
                  <Icon size={13} />
                  {f.value}
                </span>
                <span className="friend-image-wrap">
                  <img
                    src={"/art/" + f.id + ".webp"}
                    alt={f.species + " " + f.name}
                  />
                </span>
                <span className="friend-info">
                  <strong>
                    {f.species} {f.name}
                  </strong>
                  <small>{f.description}</small>
                </span>
                <span className="friend-arrow">
                  <ArrowRight size={17} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="own-photo">
          <span>
            <Camera size={18} />
            Có một bức ảnh của riêng bé?
          </span>
          <button onClick={p.onAdult}>
            Cùng người lớn thêm ảnh
            <Plus size={16} />
          </button>
        </div>
      </section>
      <section className="section bookshelf-preview">
        <div className="section-heading">
          <div>
            <p className="eyebrow">MỘT CHÚT DIỆU KỲ MỖI NGÀY</p>
            <h2>Những cuộc phiêu lưu đang chờ</h2>
          </div>
          <button className="text-button" onClick={p.onShelf}>
            Ghé tủ sách của bé
            <ArrowRight size={17} />
          </button>
        </div>
        {p.library.length ? (
          <StoryCards books={p.library.slice(0, 3)} onOpen={p.onOpen} />
        ) : (
          <div className="empty-state">
            <BookOpen size={35} />
            <p>Cuốn sách đầu tiên đang chờ bé.</p>
            <button className="button primary" onClick={p.onStart}>
              Gặp một người bạn
              <ArrowRight size={17} />
            </button>
          </div>
        )}
        {p.demo && (
          <p className="sample-note">
            <Leaf size={13} />
            Bạn đang khám phá các câu chuyện mẫu của khu vườn.
          </p>
        )}
      </section>
      <section className="wonder-section">
        <div className="wonder-intro">
          <p className="eyebrow">PHÉP MÀU BẮT ĐẦU THẬT GIẢN ĐƠN</p>
          <h2>
            Từ một bức ảnh,
            <br />
            đến một thế giới mới.
          </h2>
          <p>Bé chọn người bạn. Khu vườn lo phần còn lại.</p>
        </div>
        <div className="wonder-steps">
          <div>
            <span className="step-illustration peach">
              <Camera size={33} />
              <Sparkles size={16} />
            </span>
            <strong>Một bức ảnh nhỏ</strong>
            <p>Chọn một người bạn mà bé yêu thích.</p>
          </div>
          <span className="step-dashes">·····</span>
          <div>
            <span className="step-illustration green">
              <Leaf size={33} />
              <Heart size={16} />
            </span>
            <strong>Một người bạn mới</strong>
            <p>Với nét riêng và tài năng thật đặc biệt.</p>
          </div>
          <span className="step-dashes">·····</span>
          <div>
            <span className="step-illustration lilac">
              <BookOpen size={33} />
              <Volume2 size={16} />
            </span>
            <strong>Một cuốn sách biết nói</strong>
            <p>Mở ra, lắng nghe và cùng tưởng tượng.</p>
          </div>
        </div>
      </section>
      <section className="garden-invitation">
        <span className="leaf-ornament">❧</span>
        <p>Mỗi câu chuyện gieo một hạt mầm tốt đẹp.</p>
        <span>Cùng bé nuôi lớn sự tò mò, lòng tử tế và niềm vui khám phá.</span>
        <button className="button light" onClick={p.onStart}>
          Gieo câu chuyện đầu tiên
          <ArrowRight size={17} />
        </button>
        <Flower2 className="invitation-flower" size={100} />
      </section>
    </main>
  );
}
