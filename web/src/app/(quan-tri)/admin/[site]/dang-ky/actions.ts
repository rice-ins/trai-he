"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/quan-tri/lib/api";

/** Đổi trạng thái xử lý của 1 lượt liên hệ */
export async function setSubmissionStatus(site: string, id: string, status: string) {
  await api(`/api/sites/${encodeURIComponent(site)}/submissions/${encodeURIComponent(id)}`, { method: "PATCH", body: { status } });
  revalidatePath(`/admin/${site}/dang-ky`);
}
