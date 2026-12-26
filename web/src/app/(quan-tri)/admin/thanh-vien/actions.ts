"use server";

import { revalidatePath } from "next/cache";
import { api, attempt } from "@/quan-tri/lib/api";

const done = () => revalidatePath("/admin", "layout");
const e = encodeURIComponent;

/** Duyệt / yêu cầu bổ sung / từ chối / tạm khoá / mở khoá / chấm dứt 1 yêu cầu tham gia CLB */
export async function decideMembership(id: string, action: string, comment: string) {
  const r = await attempt(() => api(`/api/members/memberships/${e(id)}/decision`, { method: "POST", body: { action, comment } }).then(() => ({})));
  if (r.ok) done();
  return r;
}

/** Đưa thành viên vào thêm 1 CLB */
export async function addToClub(userId: string, clubId: string) {
  const r = await attempt(() => api(`/api/members/${e(userId)}/memberships`, { method: "POST", body: { club_id: clubId } }).then(() => ({})));
  if (r.ok) done();
  return r;
}

/** Khoá / mở khoá tài khoản */
export async function lockAccount(userId: string, locked: boolean, reason: string) {
  const r = await attempt(() => api(`/api/members/${e(userId)}/lock`, { method: "POST", body: { locked, reason } }).then(() => ({})));
  if (r.ok) done();
  return r;
}
