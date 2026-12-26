"use server";

import { revalidatePath } from "next/cache";
import { api, attempt } from "@/quan-tri/lib/api";

export async function grantRole(_: unknown, form: FormData) {
  const r = await attempt(() => api<{ text: string }>("/api/roles", { method: "POST", body: { email: form.get("email"), role: form.get("role"), club_id: form.get("club_id") || undefined } }));
  if (r.ok) revalidatePath("/admin/phan-quyen");
  return r.ok ? { ok: true, text: r.text } : { ok: false, text: r.error };
}

export async function revokeRole(id: string) {
  await api(`/api/roles/${encodeURIComponent(id)}`, { method: "DELETE" });
  revalidatePath("/admin/phan-quyen");
}
