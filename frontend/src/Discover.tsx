import {
  ArrowLeft,
  BookHeart,
  Camera,
  Check,
  Clapperboard,
  Flower2,
  Headphones,
  HeartHandshake,
  Languages,
  Lightbulb,
  MessagesSquare,
  Moon,
  Sparkles,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import { CHILD_FEATURES, type FeatureId, useDiscovered } from "./discovery";
import { discoveryCopy } from "./discoveryCopy";

const ICONS: Record<FeatureId, LucideIcon> = {
  create: Camera,
  friends: HeartHandshake,
  listen: Headphones,
  talk: MessagesSquare,
  explore: Sparkles,
  theater: Clapperboard,
  vocab: Sprout,
  reflect: Lightbulb,
  language: Languages,
  bedtime: Moon,
  finish: Flower2,
  shelf: BookHeart,
};

/** The child's Explore page: one big card per feature; a card lights up once the feature was used. */
export default function Discover({
  locale,
  backLabel,
  onBack,
  onTry,
}: {
  locale: string;
  backLabel: string;
  onBack: () => void;
  onTry: (id: FeatureId) => void;
}) {
  const copy = discoveryCopy(locale);
  const done = useDiscovered();

  return (
    <main className="discover-page">
      <button type="button" className="text-button" onClick={onBack}>
        <ArrowLeft size={18} />
        {backLabel}
      </button>
      <header className="discover-head">
        <h1>{copy.pageTitle}</h1>
        <p>{copy.pageNote}</p>
        <div
          className="discovery-bar"
          role="progressbar"
          aria-label={copy.pageTitle}
          aria-valuemin={0}
          aria-valuemax={CHILD_FEATURES.length}
          aria-valuenow={done.length}
        >
          <span style={{ width: `${(100 * done.length) / CHILD_FEATURES.length}%` }} />
        </div>
        <strong className="discovery-count">{copy.progress(done.length, CHILD_FEATURES.length)}</strong>
      </header>
      <ul className="discover-grid">
        {CHILD_FEATURES.map((id) => {
          const Icon = ICONS[id];
          const tried = done.includes(id);
          const item = copy.items[id];
          return (
            <li key={id}>
              <button
                type="button"
                className={"discover-card" + (tried ? " is-done" : "")}
                onClick={() => onTry(id)}
                aria-label={`${item.short}. ${tried ? copy.done : copy.tryNow}`}
              >
                <span className="discover-icon" aria-hidden="true">
                  <Icon size={40} strokeWidth={1.8} />
                  {tried && (
                    <span className="discover-star">
                      <Check size={16} strokeWidth={3} />
                    </span>
                  )}
                </span>
                <strong>{item.short}</strong>
                <small>{item.how}</small>
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
