import { useEffect, useState } from "react";
import { markFeature } from "./discovery";
import { api } from "./shared";
import { storybookCopy } from "./storybookCopy";
import type { Book } from "./types";

type Panel = { page: number; pose: string; file: string | null; reason: string | null };
type Review = { panels: Panel[]; off: number[] };

/** Adult check of the story poses: they are cut by rules, so a grown-up looks and turns off a bad one. */
export default function PoseReview({
  book,
  locale,
  token,
  onChanged,
}: {
  book: Book | null;
  locale: string;
  token: string;
  onChanged: () => void;
}) {
  const copy = storybookCopy(locale);
  const [review, setReview] = useState<Review | null>(null);
  const [saving, setSaving] = useState<number | null>(null);
  const [error, setError] = useState("");
  const bookId = book?.id;

  useEffect(() => {
    setReview(null);
    setError("");
    if (!bookId) return;
    const controller = new AbortController();
    api<Review>(`/api/books/${bookId}/poses`, { signal: controller.signal }, locale)
      .then(setReview)
      .catch((err) => {
        if (!controller.signal.aborted) setError((err as Error).message);
      });
    return () => controller.abort();
  }, [bookId, locale]);

  async function toggle(page: number) {
    if (!book || !review) return;
    const off = review.off.includes(page) ? review.off.filter((p) => p !== page) : [...review.off, page];
    setSaving(page);
    setError("");
    try {
      const saved = await api<Review>(
        `/api/books/${book.id}/poses`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json", ...(token ? { "X-Admin-Token": token } : {}) },
          body: JSON.stringify({ off }),
        },
        locale,
      );
      setReview(saved);
      markFeature("poses");
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="settings-card pose-review" aria-labelledby="pose-review-title">
      <h3 id="pose-review-title">{copy.posesTitle}</h3>
      {!book ? (
        <p className="small-note">{copy.posesNoBook}</p>
      ) : !review ? (
        !error && <p className="small-note">…</p>
      ) : !review.panels.length ? (
        <p className="small-note">{copy.posesNone}</p>
      ) : (
        <>
          <p className="small-note">{copy.posesNote}</p>
          <ul className="pose-review-grid">
            {review.panels.map((panel) => {
              const on = Boolean(panel.file) && !review.off.includes(panel.page);
              return (
                <li key={panel.page} className={on ? "" : "is-off"}>
                  {panel.file ? (
                    <img src={`${book.files_url}${panel.file}`} alt={panel.pose || copy.posePage(panel.page)} />
                  ) : (
                    <div className="pose-review-empty">{copy.poseSkipped}</div>
                  )}
                  <strong>{copy.posePage(panel.page)}</strong>
                  {panel.file ? (
                    <button
                      type="button"
                      className="button light"
                      aria-pressed={on}
                      aria-label={copy.poseUseAria(panel.page)}
                      disabled={saving !== null}
                      onClick={() => void toggle(panel.page)}
                    >
                      {on ? copy.poseOn : copy.poseOff}
                    </button>
                  ) : (
                    <small>{copy.poseReason(panel.reason || "")}</small>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {error && (
        <p className="small-note" role="status">
          {error}
        </p>
      )}
    </section>
  );
}
