"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { api, attempt } from "@/quan-tri/lib/api";
import { CONTENT_TAG } from "@/lib/content/load-bundle";

/** Lưu thông tin 1 CLB (id rỗng = tạo mới). API kiểm tra quyền và dữ liệu; lưu xong trang web hiện bản mới ngay */
export async function saveClub(id: string, data: unknown) {
  const r = await attempt(() => api<{ id: string; synced: boolean }>(id ? `/api/clubs/${encodeURIComponent(id)}` : "/api/clubs", { method: id ? "PATCH" : "POST", body: data }));
  if (r.ok) {
    revalidateTag(CONTENT_TAG, { expire: 0 });
    revalidatePath("/admin/cau-lac-bo", "layout");
  }
  return r;
}
