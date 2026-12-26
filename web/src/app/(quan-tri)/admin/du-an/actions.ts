"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { api, attempt } from "@/quan-tri/lib/api";
import { CONTENT_TAG } from "@/lib/content/load-bundle";

const e = encodeURIComponent;
/** Dự án công khai hiện trên trang web → làm mới cả trang công khai */
const done = () => {
  revalidatePath("/admin", "layout");
  revalidateTag(CONTENT_TAG, { expire: 0 });
};
type State = { ok: boolean; error: string } | null;
const str = (f: FormData, k: string) => String(f.get(k) ?? "");

/** Tạo / sửa dự án hoặc kế hoạch (id rỗng = tạo mới). Lưu xong chuyển tới trang chi tiết */
export async function saveProject(id: string, _: State, f: FormData): Promise<State> {
  const body = {
    kind: str(f, "kind") || "project", name_vi: str(f, "name_vi"), name_en: str(f, "name_en"), club_id: str(f, "club_id"), partner_club_ids: f.getAll("partner_club_ids").map(String),
    lead_id: str(f, "lead_id"), advisor_id: str(f, "advisor_id"), goals: str(f, "goals"), content: str(f, "content"), beneficiaries: str(f, "beneficiaries"),
    start_date: str(f, "start_date"), end_date: str(f, "end_date"), budget: str(f, "budget"), outputs: str(f, "outputs"),
    visibility: str(f, "visibility") || "internal", needs_riva_review: f.get("needs_riva_review") === "on",
  };
  const r = await attempt(() => api<{ id: string }>(id ? `/api/projects/${e(id)}` : "/api/projects", { method: id ? "PATCH" : "POST", body }));
  if (!r.ok) return { ok: false, error: r.error };
  done();
  redirect(`/admin/du-an/${r.id}`);
}

const run = async (path: string, method: string, body?: unknown) => {
  const r = await attempt(() => api(path, { method, body }).then(() => ({})));
  if (r.ok) done();
  return r;
};

export const transitionProject = async (id: string, action: string, comment: string) => run(`/api/projects/${e(id)}/transition`, "POST", { action, comment });
export const rivaNote = async (id: string, _action: string, comment: string) => run(`/api/projects/${e(id)}/riva-note`, "POST", { comment });
export const addProjectMember = async (id: string, userId: string) => run(`/api/projects/${e(id)}/members`, "POST", { user_id: userId });
export const removeProjectMember = async (id: string, userId: string) => run(`/api/projects/${e(id)}/members/${e(userId)}`, "DELETE");
export const removeProjectFile = async (id: string, fileId: string) => run(`/api/projects/${e(id)}/files/${e(fileId)}`, "DELETE");
export const transitionTask = async (id: string, action: string, comment: string) => run(`/api/tasks/${e(id)}/transition`, "POST", { action, comment });

/** Giao nhiệm vụ mới (taskId rỗng) hoặc sửa nhiệm vụ */
export async function saveTask(projectId: string, taskId: string, _: State, f: FormData): Promise<State> {
  const body = { title: str(f, "title"), assignee_id: str(f, "assignee_id"), start_date: str(f, "start_date"), due_date: str(f, "due_date"), priority: str(f, "priority") || "normal", description: str(f, "description") };
  const r = await run(taskId ? `/api/tasks/${e(taskId)}` : `/api/projects/${e(projectId)}/tasks`, taskId ? "PATCH" : "POST", body);
  return r.ok ? { ok: true, error: "" } : { ok: false, error: r.error };
}
