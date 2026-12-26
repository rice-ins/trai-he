"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { api, attempt } from "@/quan-tri/lib/api";
import { CONTENT_TAG } from "@/lib/content/load-bundle";

const e = encodeURIComponent;
const run = async (path: string, method: string, body?: unknown) => {
  const r = await attempt(() => api(path, { method, body }).then(() => ({})));
  if (r.ok) {
    revalidatePath("/admin", "layout");
    revalidateTag(CONTENT_TAG, { expire: 0 });
  }
  return r;
};
export const saveSponsor = async (data: unknown) => run("/api/riva/sponsor", "PUT", data);
export const removeAdvisor = async (id: string) => run(`/api/riva/advisors/${e(id)}`, "DELETE");
/** approve | decline */
export const decideBrand = async (id: string, action: string, comment: string) => run(`/api/riva/brand/${e(id)}/${e(action)}`, "POST", { comment });

export async function saveAdvisor(id: string, _: { ok: boolean; text: string } | null, f: FormData) {
  const s = (k: string) => String(f.get(k) ?? "");
  const pair = (k: string) => ({ vi: s(`${k}_vi`), en: s(`${k}_en`) });
  const r = await run(id ? `/api/riva/advisors/${e(id)}` : "/api/riva/advisors", id ? "PUT" : "POST", { name: s("name"), position: pair("position"), field: pair("field"), bio: pair("bio"), club_ids: f.getAll("club_ids").map(String), published: f.get("published") === "on", sort: s("sort") || "0" });
  return r.ok ? { ok: true, text: "Đã lưu." } : { ok: false, text: r.error };
}
