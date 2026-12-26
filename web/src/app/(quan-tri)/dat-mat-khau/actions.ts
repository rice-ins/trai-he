"use server";

import { api, ApiError } from "@/quan-tri/lib/api";
import { setSession } from "@/quan-tri/lib/session-cookie";

/** Đặt mật khẩu từ link trong email (mời / quên mật khẩu) → đăng nhập luôn */
export async function setPassword(token: string, password: string): Promise<{ ok: boolean; text: string }> {
  if (password.length < 8) return { ok: false, text: "Mật khẩu tối thiểu 8 ký tự" };
  try {
    const r = await api<{ token: string; max_age: number }>("/api/auth/set-password", { method: "POST", body: { token, password } });
    await setSession(r.token, r.max_age);
    return { ok: true, text: "" };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, text: e.message };
    throw e;
  }
}
