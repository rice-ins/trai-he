import "server-only";
import { demoMode } from "@/lib/demo/mode";

/** Nhãn cache của mọi nội dung công khai; API gọi /api/revalidate sau mỗi lần Lưu để làm mới */
export const CONTENT_TAG = "content";
export const backendUrl = () => (process.env.BACKEND_URL || "http://localhost:4000").replace(/\/$/, "");
export const siteSlug = () => process.env.SITE_SLUG || "clb";

/**
 * Đọc dữ liệu công khai. API lỗi / chưa chạy → `fallback` để trang vẫn mở được.
 * revalidate: số giây giữ bản tạm; 0 = luôn hỏi lại. Bản xem thử → lấy nội dung minh hoạ, không gọi mạng.
 */
export async function publicGet<T>(path: string, fallback: T, revalidate = 3600): Promise<T> {
  if (demoMode()) {
    const { demoResponse } = await import("@/lib/demo/respond");
    return (demoResponse(path) as T | undefined) ?? fallback;
  }
  try {
    const res = await fetch(backendUrl() + path, revalidate ? { next: { tags: [CONTENT_TAG], revalidate } } : { cache: "no-store" });
    return res.ok ? ((await res.json()) as T) : fallback;
  } catch {
    return fallback;
  }
}
