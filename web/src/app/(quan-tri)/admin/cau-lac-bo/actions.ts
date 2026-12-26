"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { api, attempt } from "@/quan-tri/lib/api";
import { CONTENT_TAG } from "@/lib/content/load-bundle";

/** Lưu thông tin 1 CLB (id rỗng = tạo mới). API kiểm tra quyền và dữ liệu; lưu xong trang web hiện bản mới ngay */
/** Gửi thông báo cho thành viên đang hoạt động của CLB */
export async function announceClub(id: string, _: { ok: boolean; text: string } | null, f: FormData) {
  const r = await attempt(() => api<{ sent: number }>(`/api/clubs/${encodeURIComponent(id)}/announce`, { method: "POST", body: { title: String(f.get("title") ?? ""), body: String(f.get("body") ?? "") } }));
  return r.ok ? { ok: true, text: `Đã gửi cho ${r.sent} thành viên.` } : { ok: false, text: r.error };
}

export async function saveClub(id: string, data: unknown) {
  const r = await attempt(() => api<{ id: string; synced: boolean }>(id ? `/api/clubs/${encodeURIComponent(id)}` : "/api/clubs", { method: id ? "PATCH" : "POST", body: data }));
  if (r.ok) {
    revalidateTag(CONTENT_TAG, { expire: 0 });
    revalidatePath("/admin/cau-lac-bo", "layout");
  }
  return r;
}
