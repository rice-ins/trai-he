"use server";

import { revalidatePath } from "next/cache";
import { api, attempt } from "@/quan-tri/lib/api";

type Result = { ok: boolean; text: string };

/** Owner mời 1 email vào site: chưa có tài khoản → API gửi email mời đặt mật khẩu; có rồi → chỉ gán quyền */
export async function inviteMember(site: string, _prev: Result | null, form: FormData): Promise<Result> {
  const r = await attempt(() =>
    api<{ text: string }>(`/api/sites/${encodeURIComponent(site)}/members`, {
      method: "POST",
      body: { email: String(form.get("email") ?? ""), role: String(form.get("role") ?? "editor") },
    }),
  );
  revalidatePath(`/admin/${site}/thanh-vien`);
  return r.ok ? { ok: true, text: r.text } : { ok: false, text: r.error };
}

/** Owner gỡ quyền 1 thành viên (không tự gỡ chính mình) */
export async function removeMember(site: string, userId: string) {
  await api(`/api/sites/${encodeURIComponent(site)}/members/${encodeURIComponent(userId)}`, { method: "DELETE" });
  revalidatePath(`/admin/${site}/thanh-vien`);
}
