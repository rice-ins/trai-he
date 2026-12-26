"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/quan-tri/lib/api";
import { clearSession, setSession } from "@/quan-tri/lib/session-cookie";
import { isLocale } from "@/i18n/config";

/**
 * Thao tác của khách / thành viên. Kết quả lỗi trả về MÃ (code) để form hiện đúng ngôn ngữ (từ điển account.errors).
 * Mọi kiểm tra dữ liệu và quyền nằm ở API; ở đây chỉ chuyển tiếp và giữ phiên trong cookie httpOnly.
 */
export type ActionResult = { ok: true } | { ok: false; code: string };
type Session = { token: string; max_age: number };

const fail = (e: unknown): ActionResult => {
  if (e instanceof ApiError) return { ok: false, code: e.code || (e.status === 429 ? "rate" : e.status === 400 ? "invalid" : "server") };
  throw e;
};
const refresh = () => revalidatePath("/[locale]/tai-khoan", "layout");

export async function registerMember(input: unknown): Promise<ActionResult> {
  try {
    await api("/api/auth/register", { method: "POST", body: input });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function verifyEmail(email: string, code: string): Promise<ActionResult> {
  try {
    const s = await api<Session>("/api/auth/verify-email", { method: "POST", body: { email, code } });
    await setSession(s.token, s.max_age);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function resendCode(email: string): Promise<ActionResult> {
  try {
    await api("/api/auth/resend-code", { method: "POST", body: { email } });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Đăng nhập. Tài khoản chưa xác thực email → code "unverified" (form chuyển sang bước nhập mã, mã mới đã được gửi) */
export async function loginMember(email: string, password: string): Promise<ActionResult> {
  try {
    const s = await api<Session>("/api/auth/login", { method: "POST", body: { email, password } });
    await setSession(s.token, s.max_age);
    return { ok: true };
  } catch (e) {
    if (e instanceof ApiError && e.code === "unverified") {
      await api("/api/auth/resend-code", { method: "POST", body: { email } }).catch(() => undefined);
      return { ok: false, code: "unverified" };
    }
    if (e instanceof ApiError && e.status === 401) return { ok: false, code: /khoá|khóa/.test(e.message) ? "locked" : "login" };
    return fail(e);
  }
}

export async function forgotMemberPassword(email: string): Promise<ActionResult> {
  try {
    await api("/api/auth/forgot", { method: "POST", body: { email } });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function signOutMember(locale: string) {
  await clearSession();
  redirect(`/${isLocale(locale) ? locale : "vi"}`);
}

export async function saveProfile(input: unknown): Promise<ActionResult> {
  try {
    await api("/api/me/profile", { method: "PUT", body: input });
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function saveGuardian(input: unknown): Promise<ActionResult> {
  try {
    await api("/api/me/guardian", { method: "PUT", body: input });
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Đặt mật khẩu từ link trong email → đăng nhập luôn */
export async function setMemberPassword(token: string, password: string): Promise<ActionResult> {
  try {
    const s = await api<Session>("/api/auth/set-password", { method: "POST", body: { token, password } });
    await setSession(s.token, s.max_age);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function joinClub(clubId: string): Promise<ActionResult> {
  try {
    await api("/api/me/memberships", { method: "POST", body: { club_id: clubId } });
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function membershipAction(id: string, action: "resubmit" | "leave" | "reapply", note = ""): Promise<ActionResult> {
  try {
    await api(`/api/me/memberships/${encodeURIComponent(id)}/${action}`, { method: "POST", body: { note } });
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Người thực hiện cập nhật tiến độ nhiệm vụ của mình */
export async function updateTaskProgress(id: string, note: string, progress: number): Promise<ActionResult> {
  try {
    await api(`/api/tasks/${encodeURIComponent(id)}/updates`, { method: "POST", body: { note, progress } });
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Bắt đầu làm / gửi sản phẩm */
export async function taskAction(id: string, action: "start" | "submit", comment = ""): Promise<ActionResult> {
  try {
    await api(`/api/tasks/${encodeURIComponent(id)}/transition`, { method: "POST", body: { action, comment } });
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function markAllRead(): Promise<void> {
  await api("/api/me/notifications/read", { method: "POST", body: { all: true } });
  refresh();
}

export async function changePassword(current: string, next: string): Promise<ActionResult> {
  try {
    const s = await api<Session>("/api/auth/change-password", { method: "POST", body: { current, next } });
    await setSession(s.token, s.max_age);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
