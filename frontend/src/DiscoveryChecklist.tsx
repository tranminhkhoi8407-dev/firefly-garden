import { Check } from "lucide-react";
import {
  ADULT_FEATURES,
  CHILD_FEATURES,
  type FeatureId,
  markFeature,
  resetDiscovered,
  useDiscovered,
} from "./discovery";
import { discoveryCopy } from "./discoveryCopy";

/** Grown-ups' checklist of what the app can do, so a first visit does not miss a feature. */
export default function DiscoveryChecklist({
  locale,
  onTry,
}: {
  locale: string;
  onTry: (id: FeatureId) => void;
}) {
  const copy = discoveryCopy(locale);
  const done = useDiscovered();
  const total = CHILD_FEATURES.length + ADULT_FEATURES.length;

  const row = (id: FeatureId) => {
    const tried = done.includes(id);
    const item = copy.items[id];
    return (
      <li key={id} className={tried ? "is-done" : ""}>
        <span className="discovery-mark" aria-hidden="true">
          {tried && <Check size={16} />}
        </span>
        <div>
          <strong>{item.title}</strong>
          <small>{item.how}</small>
        </div>
        {id === "voiceStudio" ? (
          <a className="button light" href="/voice-studio.html" onClick={() => markFeature("voiceStudio")}>
            {copy.tryNow}
          </a>
        ) : (
          <button type="button" className="button light" onClick={() => onTry(id)}>
            {copy.tryNow}
          </button>
        )}
        <span className="sr-only">{tried ? copy.done : ""}</span>
      </li>
    );
  };

  return (
    <section className="settings-card discovery" aria-labelledby="discovery-title">
      <div className="discovery-head">
        <h3 id="discovery-title">{copy.title}</h3>
        <span className="discovery-count">{copy.progress(done.length, total)}</span>
      </div>
      <div
        className="discovery-bar"
        role="progressbar"
        aria-label={copy.title}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done.length}
      >
        <span style={{ width: `${(100 * done.length) / total}%` }} />
      </div>
      <p className="small-note">{copy.note}</p>
      <p className="discovery-group">{copy.forChild}</p>
      <ul className="discovery-list">{CHILD_FEATURES.map(row)}</ul>
      <p className="discovery-group">{copy.forAdult}</p>
      <ul className="discovery-list">{ADULT_FEATURES.map(row)}</ul>
      {done.length > 0 && (
        <button type="button" className="text-button" onClick={resetDiscovered}>
          {copy.reset}
        </button>
      )}
    </section>
  );
}
