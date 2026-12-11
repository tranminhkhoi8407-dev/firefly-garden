import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, LoaderCircle, ShieldCheck } from "lucide-react";
import { getUi } from "./i18n";
import { presentationFor } from "./presentation";
import { api, Modal } from "./shared";
import type { Book, InspectorData } from "./types";

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function InspectorModal({
  book,
  locale,
  onClose,
}: {
  book: Book;
  locale: string;
  onClose: () => void;
}) {
  const ui = getUi(locale);
  const [tab, setTab] = useState<"overview" | "prompts" | "quality" | "events">("overview");
  const [data, setData] = useState<InspectorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    void api<InspectorData>(`/api/books/${book.id}/inspector`, {
      signal: controller.signal,
    }, locale)
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setLoadError((err as Error).message);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [book.id, locale]);

  const story = book.stories[locale] || book.stories.vi || Object.values(book.stories)[0];
  const timingSources = [
    ...new Set(book.audio.pages.map((p) => p.timing_source).filter(Boolean)),
  ].join(", ");
  const audioLangCount = new Set(
    book.audio.pages.filter((p) => p.file).map((p) => p.language),
  ).size;

  return (
    <Modal
      title={ui.inspectorModalTitle}
      onClose={onClose}
      closeLabel={ui.closeLabel}
      wide
    >
      <div className="adult-header">
        <ShieldCheck size={27} />
        <h2>{story?.title || book.id}</h2>
        <p>{book.result.provenance}</p>
      </div>

      {book.result.mode === "demo" && (
        <p className="fixture-notice">
          {ui.inspectorDemoBanner(book.audio.provider, Boolean(book.character_audio))}
        </p>
      )}
      {presentationFor(book) && (
        <p className="fixture-notice">{ui.inspectorR2Banner}</p>
      )}

      <div className="quality-grid">
        <div>
          <small>{ui.inspectorScanTitle}</small>
          <strong>
            {book.result.scan.species} · {book.result.scan.color}
          </strong>
          <span>
            {book.result.mode === "demo"
              ? ui.inspectorScanDemoReason
              : ui.inspectorScanLiveConf(Math.round(book.result.scan.confidence * 100))}
          </span>
        </div>
        <div>
          <small>{ui.inspectorStructureTitle}</small>
          <strong>{ui.inspectorStructureValue}</strong>
          <span>
            {ui.inspectorStructureAreas(
              new Set(book.stories.en?.pages.map((p) => p.area_id) || []).size || 4,
            )}
          </span>
        </div>
        <div>
          <small>{ui.inspectorAudioTitle}</small>
          <strong>
            {ui.inspectorAudioValue(Object.keys(book.stories).length, audioLangCount)}
          </strong>
          <span>{book.audio.provider}</span>
        </div>
      </div>

      <div className="inspector-tabs" role="tablist" aria-label={ui.inspectorModalTitle}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "overview"}
          className={tab === "overview" ? "active" : ""}
          onClick={() => setTab("overview")}
        >
          {ui.inspectorTabOverview}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "prompts"}
          className={tab === "prompts" ? "active" : ""}
          onClick={() => setTab("prompts")}
        >
          {ui.inspectorTabPrompts}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "quality"}
          className={tab === "quality" ? "active" : ""}
          onClick={() => setTab("quality")}
        >
          {ui.inspectorTabQuality}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "events"}
          className={tab === "events" ? "active" : ""}
          onClick={() => setTab("events")}
        >
          {ui.inspectorTabEvents}
        </button>
      </div>

      {loading && (
        <p className="inspector-loading" role="status">
          <LoaderCircle size={18} className="spin" />
          {ui.readerLoading}
        </p>
      )}
      {loadError && <p className="fixture-notice">{loadError}</p>}

      {tab === "overview" && (
        <div className="inspector-panel">
          <div className="inspector-kv-grid">
            <div>
              <small>Book ID</small>
              <code>{book.id}</code>
            </div>
            <div>
              <small>Characters</small>
              <span>
                {book.result.main_id} + {book.result.supporting_id}
              </span>
            </div>
            <div>
              <small>Timing</small>
              <span>{timingSources || "none"}</span>
            </div>
            <div>
              <small>Budget</small>
              <span>
                ${Number(book.result.budget?.estimated_committed_usd || 0).toFixed(4)}
                {book.result.budget?.limit_usd
                  ? ` / $${book.result.budget.limit_usd}`
                  : ""}
              </span>
            </div>
          </div>

          {data?.character_meta && (
            <details className="technical-details" open>
              <summary>Character &amp; Config Provenance</summary>
              <pre>{JSON.stringify(data.character_meta, null, 2)}</pre>
            </details>
          )}
        </div>
      )}

      {tab === "prompts" && (
        <div className="inspector-panel">
          <p className="small-note">{ui.inspectorPromptsTitle}</p>
          <div className="prompt-cards">
            {story.pages.map((p) => {
              const promptFromJson =
                data?.prompts?.[String(p.number)] ||
                data?.prompts?.[`page_${p.number}`] ||
                p.illustration_prompt;
              return (
                <article className="prompt-card" key={p.number}>
                  <header>
                    <strong>Page {p.number}</strong>
                    <span>
                      {p.area_id} · {p.pose} · {p.expression}
                    </span>
                  </header>
                  <p>{promptFromJson}</p>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === "quality" && (
        <div className="inspector-panel">
          <details className="technical-details" open>
            <summary>{ui.inspectorQualitySummary}</summary>
            {Object.keys(book.quality).length ? (
              Object.entries(book.quality).map(([lang, q]) => (
                <p key={lang}>
                  <strong>{ui.inspectorQualityRow(lang, q.passed, q.repairs)}</strong> ·{" "}
                  <a
                    href={book.files_url + `quality/${lang}/result.json`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {ui.inspectorViewReport}
                  </a>
                </p>
              ))
            ) : (
              <p>{ui.inspectorQualityEmpty}</p>
            )}
            {Object.entries(book.back_translations).map(([lang, b]) => (
              <p key={lang}>
                {ui.inspectorBackTranslationRow(lang, b.differences.length)} ·{" "}
                <a
                  href={book.files_url + `back-translation/${lang}.json`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {ui.inspectorViewDiff}
                </a>
              </p>
            ))}
            <p>{ui.inspectorTimingNote(timingSources || "none")}</p>
          </details>

          {data?.timing_summary && Object.keys(data.timing_summary).length > 0 && (
            <div className="timing-summary-grid">
              {Object.entries(data.timing_summary).map(([lang, stats]) => (
                <div key={lang} className="timing-card">
                  <strong>{lang}</strong>
                  <span>{stats.pages} pages</span>
                  <span>{stats.total_duration_s}s total</span>
                  <span>
                    coverage: {Math.round(stats.mean_coverage * 100)}%
                  </span>
                </div>
              ))}
            </div>
          )}

          {data?.audio_provenance && (
            <details className="technical-details">
              <summary>Audio Provenance JSON</summary>
              <pre>{JSON.stringify(data.audio_provenance, null, 2)}</pre>
            </details>
          )}
        </div>
      )}

      {tab === "events" && (
        <div className="inspector-panel">
          <p className="small-note">{ui.inspectorEventsTitle}</p>
          {data?.events?.length ? (
            <div className="events-table-wrap">
              <table className="events-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Step</th>
                    <th>Event</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {data.events.slice(0, 60).map((ev, i) => (
                    <tr key={i}>
                      <td>{ev.at ? String(ev.at).slice(11, 19) : "—"}</td>
                      <td>{ev.step || "—"}</td>
                      <td>{String(ev.event || ev.raw || "—")}</td>
                      <td>
                        {typeof ev.duration_seconds === "number"
                          ? `${ev.duration_seconds.toFixed(2)}s`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="small-note">No events.jsonl entries recorded.</p>
          )}

          <p className="small-note" style={{ marginTop: 18 }}>
            {ui.inspectorArtifactsTitle} ({data?.artifacts?.length || 0})
          </p>
          {data?.artifacts?.length ? (
            <ul className="artifacts-list">
              {data.artifacts.map((art) => (
                <li key={art.file}>
                  <a
                    href={book.files_url + art.file}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FileText size={14} />
                    <span>{art.file}</span>
                    <small>{formatBytes(art.bytes)}</small>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}

      <div className="artifact-links">
        {book.result.animation_file && (
          <a
            href={book.files_url + book.result.animation_file}
            target="_blank"
            rel="noreferrer"
          >
            Animation JSON
            <ExternalLink size={14} />
          </a>
        )}
        <a
          href={book.files_url + "scan.json"}
          target="_blank"
          rel="noreferrer"
        >
          Scan JSON
        </a>
        <a
          href={book.files_url + "illustration-prompts.json"}
          target="_blank"
          rel="noreferrer"
        >
          Prompts JSON
        </a>
        <a
          href={book.files_url + "audio-manifest.json"}
          target="_blank"
          rel="noreferrer"
        >
          Audio manifest
        </a>
        <a
          href={book.files_url + "viewer.html"}
          target="_blank"
          rel="noreferrer"
        >
          {ui.inspectorStandaloneViewer}
        </a>
        <a
          className="button primary"
          href={"/api/books/" + book.id + "/download"}
        >
          <Download size={17} />
          {ui.inspectorDownloadZip}
        </a>
      </div>
    </Modal>
  );
}
