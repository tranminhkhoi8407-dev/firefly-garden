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
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new Error(
      "Chưa kết nối được với khu vườn. Kiểm tra ứng dụng đang chạy rồi thử lại nhé.",
    );
  }
  if (!response.ok) {
    let detail = "";
    try {
      const data = await response.json();
      if (typeof data.detail === "string") detail = data.detail;
    } catch {
      /* no response body */
    }
    const messages: Record<number, string> = {
      401: "Cần mã truy cập người lớn. Nhập mã trong mục Dành cho người lớn rồi thử lại.",
      403: "Yêu cầu chưa được cho phép. Hãy mở ứng dụng từ địa chỉ cục bộ và thử lại.",
      404: "Nội dung này không còn sẵn. Tải lại tủ sách để chọn một cuốn khác nhé.",
      413: detail.includes("megapixels")
        ? "Ảnh quá lớn. Chọn ảnh không quá 24 megapixel nhé."
        : "Ảnh quá lớn. Chọn ảnh không quá 10 MB nhé.",
      429: "Khu vườn đang có nhiều yêu cầu. Đợi một chút rồi thử lại nhé.",
      503: "Chức năng tạo truyện chưa sẵn sàng. Người lớn có thể kiểm tra cấu hình hoặc mở một sách mẫu.",
    };
    throw new Error(
      detail.includes("readable JPEG")
        ? "Chưa đọc được ảnh này. Hãy chọn một ảnh JPEG, PNG hoặc WebP hợp lệ."
        : detail.includes("Unknown photo")
          ? "Ảnh này chưa có sẵn. Tải lại danh sách rồi chọn ảnh khác nhé."
          : messages[response.status] ||
            "Chưa hoàn tất yêu cầu. Dữ liệu đã lưu vẫn được giữ; hãy thử lại nhé.",
    );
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
