"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { api, ApiError } from "@/quan-tri/lib/api";
import { CONTENT_TAG } from "@/lib/content/load-bundle";

/** Thao tác của khách / thành viên với sự kiện và thư viện. Lỗi trả về MÃ để hiện đúng ngôn ngữ */
type Result = { ok: true; status?: string; already?: boolean } | { ok: false; code: string };
const e = encodeURIComponent;

async function run(path: string, method: string, body?: unknown): Promise<Result> {
  try {
    const r = await api<{ status?: string; already?: boolean }>(path, { method, body });
    revalidateTag(CONTENT_TAG, { expire: 0 });
    revalidatePath("/[locale]/tai-khoan", "layout");
    return { ok: true, status: r?.status, already: r?.already };
  } catch (err) {
    if (err instanceof ApiError) return { ok: false, code: err.code || (err.status === 401 ? "login" : err.status === 429 ? "rate" : "server") };
    throw err;
  }
}

export const registerEvent = async (code: string) => run(`/api/me/events/${e(code)}/register`, "POST");
export const cancelEvent = async (code: string) => run(`/api/me/events/${e(code)}/register`, "DELETE");
export const registerGuest = async (code: string, guest: { full_name: string; email: string; phone: string }) => run(`/api/v1/events/${e(code)}/register`, "POST", guest);
export const sendSurvey = async (code: string, rating: number, comment: string) => run(`/api/me/events/${e(code)}/survey`, "POST", { rating, comment });
export const checkin = async (token: string) => run("/api/me/checkin", "POST", { token });

export const borrowItem = async (id: string) => run(`/api/me/library/items/${e(id)}/borrow`, "POST");
export const cancelLoan = async (id: string) => run(`/api/me/library/loans/${e(id)}`, "DELETE");
export const sendReview = async (id: string, rating: number, body: string) => run(`/api/me/library/items/${e(id)}/review`, "POST", { rating, body });
