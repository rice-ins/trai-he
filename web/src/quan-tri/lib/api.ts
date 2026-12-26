import "server-only";
import { cookies, headers } from "next/headers";
import { demoMode } from "@/lib/demo/mode";
import { notFound, redirect } from "next/navigation";

/**
 * Gọi API NestJS từ server Next.js (server component, server action, route handler)
 * bằng phiên đăng nhập trong cookie httpOnly. Quyền thật sự được kiểm tra ở API.
 */

export const SESSION_COOKIE = "luyt_token";
export const apiUrl = () => {
  const url = process.env.BACKEND_URL;
  // trên máy mặc định API ở cổng 4000; bản chạy thật thiếu biến thì báo rõ thay vì lỗi kết nối khó hiểu
  if (!url && process.env.NODE_ENV === "production") throw new Error("Thiếu biến môi trường BACKEND_URL (địa chỉ API)");
  return (url || "http://localhost:4000").replace(/\/$/, "");
};

/** IP của khách đang gọi web (Vercel / proxy đặt x-forwarded-for; lấy địa chỉ đầu tiên) */
export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "";
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** mã lỗi của API (vd "emailTaken") để hiện đúng ngôn ngữ */
    public code = "",
  ) {
    super(message);
  }
}

type Init = { method?: string; body?: unknown; query?: Record<string, string | number | undefined | null> };

export async function api<T = unknown>(path: string, init: Init = {}): Promise<T> {
  // đọc cookie trước: trang quản trị thành trang động, không bị dựng sẵn lúc build (khi build chưa cần BACKEND_URL)
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (demoMode()) throw new ApiError(503, "Đây là bản xem thử giao diện, chức năng này cần nối API", "demo");
  const url = new URL(apiUrl() + path);
  for (const [k, v] of Object.entries(init.query ?? {})) if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  const ip = await clientIp();
  const secret = process.env.WEB_SECRET;
  let res: Response | null = null;
  // chưa kết nối được (API đang khởi động lại khi sửa code) → thử lại trong ~15 giây; request chưa tới API nên thử lại an toàn
  for (let attempt = 0; !res; attempt++) {
    try {
      res = await fetch(url, {
        method: init.method ?? "GET",
        headers: {
          ...(token && { authorization: `Bearer ${token}` }),
          // API chỉ tin IP khách khi kèm đúng khoá chung (giới hạn tần suất đăng nhập, gửi form theo từng khách)
          ...(secret && ip && { "x-web-secret": secret, "x-client-ip": ip }),
          ...(init.body !== undefined && { "content-type": "application/json" }),
        },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
        cache: "no-store",
      });
    } catch (e) {
      const refused = (e as { cause?: { code?: string } }).cause?.code === "ECONNREFUSED";
      if (!refused || attempt >= 30) throw new ApiError(503, `Không kết nối được API (${apiUrl()}). Đã chạy API ("npm run dev:api") chưa?`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string | string[]; code?: string } | null;
    const msg = Array.isArray(body?.message) ? body.message[0] : body?.message;
    throw new ApiError(res.status, msg || res.statusText, body?.code ?? "");
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/** Cho trang: chưa đăng nhập → /login; không có quyền / không tồn tại → 404 */
export async function apiPage<T = unknown>(path: string, init?: Init): Promise<T> {
  try {
    return await api<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 401) redirect("/login");
      if (e.status === 403 || e.status === 404) notFound();
    }
    throw e;
  }
}

/** Như apiPage nhưng không có thì trả null (thay cho .maybeSingle()) */
export async function apiMaybe<T = unknown>(path: string, init?: Init): Promise<T | null> {
  try {
    return await api<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) return null;
    if (e instanceof ApiError && e.status === 401) redirect("/login");
    throw e;
  }
}

/** Cho server action: lỗi API → { ok: false, error } để form hiển thị */
export async function attempt<T>(fn: () => Promise<T>): Promise<({ ok: true } & T) | { ok: false; error: string }> {
  try {
    const r = await fn();
    return { ...(r ?? ({} as T)), ok: true } as { ok: true } & T;
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, error: e.message };
    throw e;
  }
}
