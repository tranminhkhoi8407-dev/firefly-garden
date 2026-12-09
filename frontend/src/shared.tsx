import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import {
  Compass,
  Footprints,
  Heart,
  Lightbulb,
  Sparkles,
  Sun,
  X,
} from "lucide-react";

export const LANGUAGES = [
  ["vi", "Tiếng Việt"],
  ["en", "English"],
  ["fr-FR", "Français"],
  ["es-ES", "Español"],
];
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
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    let message = "Kết nối chưa sẵn sàng.";
    try {
      const data = await response.json();
      if (typeof data.detail === "string") message = data.detail;
    } catch {
      /* no response body */
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}
export function Brand({ small = false }: { small?: boolean }) {
  return (
    <span className={"brand " + (small ? "small" : "")}>
      <span className="brand-mark">
        <Sparkles size={small ? 23 : 27} />
      </span>
      <span>
        <strong>
          đom đóm<span>.</span>
        </strong>
        {!small && <small>KHU VƯỜN KỂ CHUYỆN</small>}
      </span>
    </span>
  );
}
export function Modal({
  children,
  title,
  onClose,
  wide = false,
}: {
  children: ReactNode;
  title: string;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    ref.current?.querySelector<HTMLElement>("button,input,select")?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab") {
        const controls = Array.from(
          ref.current?.querySelectorAll<HTMLElement>(
            'button:not(:disabled),input,select,a[href],[tabindex="0"]',
          ) || [],
        );
        if (!controls.length) return;
        const first = controls[0],
          last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handle);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", handle);
      previous?.focus();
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
      >
        <button
          className="icon-button modal-close"
          aria-label="Đóng"
          onClick={onClose}
        >
          <X size={21} />
        </button>
        {children}
      </section>
    </div>
  );
}
