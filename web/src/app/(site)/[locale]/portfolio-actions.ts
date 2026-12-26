"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/quan-tri/lib/api";

/** Thao tác với hồ sơ năng lực của chính mình. Lỗi trả về MÃ để hiện đúng ngôn ngữ (từ điển portfolio.errors) */
type Result = { ok: true; id?: string; token?: string } | { ok: false; code: string };
const e = encodeURIComponent;
const BASE = "/api/me/portfolio";

async function run(path: string, method: string, body?: unknown): Promise<Result> {
  try {
    const r = await api<{ id?: string; token?: string }>(BASE + path, { method, body });
    revalidatePath("/[locale]/tai-khoan", "layout");
    return { ok: true, id: r?.id, token: r?.token };
  } catch (err) {
    if (err instanceof ApiError) return { ok: false, code: err.code || "server" };
    throw err;
  }
}

export const saveItem = async (id: string, data: unknown) => run(id ? `/${e(id)}` : "", id ? "PUT" : "POST", data);
export const deleteItem = async (id: string) => run(`/${e(id)}`, "DELETE");
export const actItem = async (id: string, action: "declare" | "submit" | "withdraw") => run(`/${e(id)}/${action}`, "POST");
export const addLink = async (id: string, url: string, name: string) => run(`/${e(id)}/evidence`, "POST", { url, name });
export const removeEvidence = async (id: string, eid: string) => run(`/${e(id)}/evidence/${e(eid)}`, "DELETE");
export const setPublic = async (id: string, value: boolean) => run(`/${e(id)}/visibility`, "POST", { public: value });
export const saveShare = async (data: { enabled: boolean; renew?: boolean; show_school: boolean; show_bio: boolean; show_clubs: boolean }) => run("/share", "POST", data);
