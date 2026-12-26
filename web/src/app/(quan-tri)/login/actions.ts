"use server";

import { api, ApiError } from "@/quan-tri/lib/api";
import { setSession } from "@/quan-tri/lib/session-cookie";

type Result = { ok: boolean; text: string };

export async function login(email: string, password: string): Promise<Result> {
  try {
    const r = await api<{ token: string; max_age: number }>("/api/auth/login", { method: "POST", body: { email, password } });
    await setSession(r.token, r.max_age);
    return { ok: true, text: "" };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, text: e.status === 401 ? "Sai email hoặc mật khẩu" : e.message };
    throw e;
  }
}

/** Gửi link đặt lại mật khẩu vào email */
export async function forgotPassword(email: string): Promise<Result> {
  try {
    await api("/api/auth/forgot", { method: "POST", body: { email } });
    return { ok: true, text: "Nếu email có tài khoản, link đặt lại mật khẩu đã được gửi vào hộp thư" };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, text: e.message };
    throw e;
  }
}
