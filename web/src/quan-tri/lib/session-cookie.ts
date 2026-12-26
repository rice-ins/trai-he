import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/quan-tri/lib/api";

/** Lưu phiên đăng nhập (JWT từ API) vào cookie httpOnly — JavaScript trên trang không đọc được */
export async function setSession(token: string, maxAge: number) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}
