"use server";

import { revalidatePath } from "next/cache";
import { api, attempt } from "@/quan-tri/lib/api";

type Result = { ok: boolean; text: string };

/** Owner lưu cài đặt site (API kiểm tra quyền owner) */
export async function saveSettings(site: string, _prev: Result | null, form: FormData): Promise<Result> {
  const body = Object.fromEntries(["name", "site_url", "revalidate_url"].map((k) => [k, String(form.get(k) ?? "")]));
  const r = await attempt(() => api(`/api/sites/${encodeURIComponent(site)}`, { method: "PATCH", body }));
  revalidatePath(`/admin/${site}`, "layout");
  return r.ok ? { ok: true, text: "Đã lưu cài đặt" } : { ok: false, text: r.error };
}

/** Thử gọi landing page làm mới dữ liệu */
export async function testRevalidate(site: string): Promise<Result> {
  try {
    const r = await api<{ ok: boolean; reason: string }>(`/api/sites/${encodeURIComponent(site)}/revalidate`, { method: "POST" });
    return r.ok ? { ok: true, text: "Trang web đã nhận lệnh cập nhật" } : { ok: false, text: r.reason };
  } catch (e) {
    return { ok: false, text: e instanceof Error ? e.message : "Không gọi được API" };
  }
}
