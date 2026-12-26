"use server";

import { revalidatePath } from "next/cache";
import { api, attempt } from "@/quan-tri/lib/api";

const e = encodeURIComponent;
/** review | verify | revise | reject | comment (nhận xét, không đổi trạng thái) */
export async function handlePortfolio(id: string, action: string, comment: string) {
  const r = await attempt(() => (action === "comment" ? api(`/api/portfolio/${e(id)}/comment`, { method: "POST", body: { comment } }) : api(`/api/portfolio/${e(id)}/transition`, { method: "POST", body: { action, comment } })).then(() => ({})));
  if (r.ok) revalidatePath("/admin", "layout");
  return r;
}
