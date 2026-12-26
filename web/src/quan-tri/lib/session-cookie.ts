import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/quan-tri/lib/api";

/** Cookie đánh dấu "đang đăng nhập" cho giao diện (đọc được bằng JavaScript, không chứa phiên). Phiên thật nằm ở cookie httpOnly */
export const SIGNED_IN_COOKIE = "luyt_in";

/** Lưu phiên đăng nhập (JWT từ API) vào cookie httpOnly — JavaScript trên trang không đọc được */
export async function setSession(token: string, maxAge: number) {
  const jar = await cookies();
  const base = { sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge };
  jar.set(SESSION_COOKIE, token, { ...base, httpOnly: true });
  jar.set(SIGNED_IN_COOKIE, "1", { ...base, httpOnly: false });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(SIGNED_IN_COOKIE);
}
