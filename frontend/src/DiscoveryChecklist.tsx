import { Compass } from "lucide-react";
import { CHILD_FEATURES, resetDiscovered, useDiscovered } from "./discovery";
import { discoveryCopy } from "./discoveryCopy";

/** Settings card that points grown-ups to the child's Explore page. */
export default function DiscoveryChecklist({ locale, onOpen }: { locale: string; onOpen: () => void }) {
  const copy = discoveryCopy(locale);
  const done = useDiscovered();
  return (
    <section className="settings-card discovery" aria-labelledby="discovery-title">
      <div className="discovery-head">
        <h3 id="discovery-title">{copy.title}</h3>
        <span className="discovery-count">{copy.progress(done.length, CHILD_FEATURES.length)}</span>
      </div>
      <p className="small-note">{copy.note}</p>
      <div className="discovery-actions">
        <button type="button" className="button light" onClick={onOpen}>
          <Compass size={17} />
          {copy.openPage}
        </button>
        {done.length > 0 && (
          <button type="button" className="text-button" onClick={resetDiscovered}>
            {copy.reset}
          </button>
        )}
      </div>
    </section>
  );
}
