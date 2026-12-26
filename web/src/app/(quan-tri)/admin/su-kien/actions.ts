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

export async function saveEvent(id: string, _: { error: string } | null, f: FormData) {
  const s = (k: string) => String(f.get(k) ?? "");
  const body = {
    name_vi: s("name_vi"), name_en: s("name_en"), type: s("type"), club_id: s("club_id"), owner_id: s("owner_id"), project_id: s("project_id"), starts_at: s("starts_at"), ends_at: s("ends_at"), register_deadline: s("register_deadline"),
    format: s("format"), location: s("location"), meeting_url: s("meeting_url"), capacity: s("capacity") || "0", audience: s("audience"), needs_approval: f.get("needs_approval") === "on", registration_open: f.get("registration_open") === "on",
    content_vi: s("content_vi"), content_en: s("content_en"),
  };
  const r = await attempt(() => api<{ id: string }>(id ? `/api/events/${e(id)}` : "/api/events", { method: id ? "PATCH" : "POST", body }));
  if (!r.ok) return { error: r.error };
  done();
  redirect(`/admin/su-kien/${r.id}`);
}

export const transitionEvent = async (id: string, action: string, comment: string) => run(`/api/events/${e(id)}/transition`, "POST", { action, comment });
/** confirm | reject | attend | absent */
export const decideRegistration = async (id: string, regId: string, action: string, comment: string) => run(`/api/events/${e(id)}/registrations/${e(regId)}/${e(action)}`, "POST", { comment });
