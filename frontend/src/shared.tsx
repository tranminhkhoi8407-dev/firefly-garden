import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import {
  Compass,
  Footprints,
  Heart,
  Lightbulb,
  Sun,
  X,
} from "lucide-react";
import { FRIEND_META, getUi } from "./i18n";
import type { LocaleCode } from "./types";

export const LANGUAGES = [
  ["vi", "Tiếng Việt"],
  ["en", "English"],
  ["fr-FR", "Français"],
  ["es-ES", "Español"],
] as const;

export const FRIENDS = [
  {
    id: "mimi",
    name: "Mimi",
    species: "Thỏ",
    value: "Dũng cảm",
    description: "Một bước nhỏ, một điều mới.",
    icon: Sun,
    tone: "peach",
  },
  {
    id: "nori",
    name: "Nori",
    species: "Mèo",
    value: "Tò mò",
    description: "Điều kỳ diệu ở ngay quanh mình.",
    icon: Compass,
    tone: "lilac",
  },
  {
    id: "bobo",
    name: "Bobo",
    species: "Chó",
    value: "Tử tế",
    description: "Có bạn, mọi việc đều vui hơn.",
    icon: Heart,
    tone: "green",
  },
  {
    id: "lulu",
    name: "Lulu",
    species: "Vịt",
    value: "Sáng tạo",
    description: "Luôn có một cách thật hay!",
    icon: Lightbulb,
    tone: "yellow",
  },
  {
    id: "tilo",
    name: "Tilo",
    species: "Rùa",
    value: "Kiên trì",
    description: "Từng bước một, mình sẽ tới.",
    icon: Footprints,
    tone: "blue",
  },
];

export function friendMeta(id: string, locale: string) {
  const safeLocale = (locale in FRIEND_META.mimi ? locale : "vi") as LocaleCode;
  return FRIEND_META[id]?.[safeLocale] || FRIEND_META[id]?.vi || {
    name: id,
    species: "",
    value: "",
    slogan: "",
    skill: "",
  };
}

export function stored<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Reading remains available in private/restricted storage mode. */
  }
}

export async function api<T>(
  url: string,
  init?: RequestInit,
  locale = "vi",
): Promise<T> {
  const ui = getUi(locale);
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new Error(ui.errors.network);
  }
  const rawText = await response.text();
  const trimmed = rawText.trimStart();
  if (!response.ok) {
    let detail = "";
    try {
      const data = JSON.parse(rawText) as { detail?: unknown };
      if (typeof data.detail === "string") detail = data.detail;
    } catch {
      /* response body is not JSON (e.g. proxy HTML error page) */
    }
    const messages: Record<number, string> = {
      401: ui.errors.unauthorized,
      403: ui.errors.forbidden,
      404: ui.errors.notFound,
      413: detail.includes("megapixels")
        ? ui.errors.tooLargePixels
        : ui.errors.tooLargeBytes,
      429: ui.errors.rateLimited,
      503: ui.errors.unavailable,
    };
    throw new Error(
      detail.includes("readable JPEG")
        ? ui.errors.badImage
        : detail.includes("Unknown photo")
          ? ui.errors.unknownPhoto
          : messages[response.status] || ui.errors.generic,
    );
  }
  if (!trimmed || trimmed.startsWith("<")) {
    throw new Error(ui.errors.network);
  }
  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw new Error(ui.errors.generic);
  }
}

export function getSparks(): string[] {
  return stored<string[]>("firefly-sparks-v1", []);
}

export function awardSpark(sparkId: string): { next: string[]; added: boolean } {
  const cur = getSparks();
  if (cur.includes(sparkId)) return { next: cur, added: false };
  const next = [...cur, sparkId];
  save("firefly-sparks-v1", next);
  return { next, added: true };
}

export function Brand({
  small = false,
  locale = "vi",
}: {
  small?: boolean;
  locale?: string;
}) {
  const ui = getUi(locale);
  return (
    <span className={"brand " + (small ? "small" : "")}>
      <span className="brand-gameloft-wrap">
        <img
          src="/art/gameloft-logo.png"
          alt="Gameloft"
          className="brand-gameloft-logo"
          draggable="false"
        />
      </span>
      <span className="brand-wordmark">
        <strong>{ui.brandTitle}</strong>
        {!small && <small>{ui.brandSubtitle}</small>}
      </span>
    </span>
  );
}

export function Modal({
  children,
  title,
  onClose,
  wide = false,
  closeLabel = "Close",
}: {
  children: ReactNode;
  title: string;
  onClose: () => void;
  wide?: boolean;
  closeLabel?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const controls = () =>
      Array.from(
        ref.current?.querySelectorAll<HTMLElement>(
          "button,input,select,textarea,a[href],summary,[tabindex]",
        ) || [],
      ).filter(
        (el) =>
          !el.matches(':disabled,[tabindex="-1"]') &&
          el.getClientRects().length > 0 &&
          getComputedStyle(el).visibility !== "hidden",
      );
    (controls()[0] || ref.current)?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handle = (event: KeyboardEvent) => {
      const dialogs = document.querySelectorAll('[role="dialog"]');
      if (dialogs[dialogs.length - 1] !== ref.current) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close.current();
      }
      if (event.key === "Tab") {
        const items = controls();
        if (!items.length) {
          event.preventDefault();
          ref.current?.focus();
          return;
        }
        const first = items[0],
          last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last ||
            !ref.current?.contains(document.activeElement))
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handle);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", handle);
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={ref}
        className={"modal " + (wide ? "wide" : "")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <button
          className="icon-button modal-close"
          aria-label={closeLabel}
          onClick={onClose}
        >
          <X size={21} />
        </button>
        {children}
      </section>
    </div>
  );
}
