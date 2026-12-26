"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { api, attempt } from "@/quan-tri/lib/api";
import { CONTENT_TAG } from "@/lib/content/load-bundle";

const e = encodeURIComponent;
const done = () => {
  revalidatePath("/admin", "layout");
  revalidateTag(CONTENT_TAG, { expire: 0 });
};
const run = async (path: string, method: string, body?: unknown) => {
  const r = await attempt(() => api(path, { method, body }).then(() => ({})));
  if (r.ok) done();
  return r;
};
type State = { ok: boolean; text: string } | null;

export async function saveItem(id: string, _: State, f: FormData): Promise<State> {
  const s = (k: string) => String(f.get(k) ?? "");
  const body = {
    kind: s("kind"), title: s("title"), authors: s("authors"), topics: s("topics"), category_id: s("category_id"), language: s("language"), publisher: s("publisher"), year: s("year"), intro_vi: s("intro_vi"), intro_en: s("intro_en"),
    copies_total: s("copies_total") || "0", rights: s("rights"), rights_note: s("rights_note"), file_access: s("file_access") || "members", published: f.get("published") === "on",
  };
  const r = await attempt(() => api<{ id: string }>(id ? `/api/library/items/${e(id)}` : "/api/library/items", { method: id ? "PATCH" : "POST", body }));
  if (!r.ok) return { ok: false, text: r.error };
  done();
  if (!id) redirect(`/admin/thu-vien/${r.id}`);
  return { ok: true, text: "Đã lưu." };
}

export async function addCategory(_: State, f: FormData): Promise<State> {
  const r = await run("/api/library/categories", "POST", { name_vi: String(f.get("name_vi") ?? ""), name_en: String(f.get("name_en") ?? "") });
  return r.ok ? { ok: true, text: "Đã thêm." } : { ok: false, text: r.error };
}
export const removeCategory = async (id: string) => run(`/api/library/categories/${e(id)}`, "DELETE");
export const removeFile = async (id: string) => run(`/api/library/items/${e(id)}/file`, "DELETE");
export async function archiveItem(id: string) {
  const r = await run(`/api/library/items/${e(id)}`, "DELETE");
  if (r.ok) redirect("/admin/thu-vien");
  return r;
}
/** lend | return | reject */
export const handleLoan = async (id: string, action: string, comment: string) => run(`/api/library/loans/${e(id)}/${e(action)}`, "POST", { comment });
/** approve | hide */
export const moderateReview = async (id: string, action: string) => run(`/api/library/reviews/${e(id)}/${e(action)}`, "POST");
