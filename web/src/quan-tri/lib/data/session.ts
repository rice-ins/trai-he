import "server-only";
import { cache } from "react";
import { getBlueprint } from "@clb/shared/blueprints";
import type { Role, Scope } from "@clb/shared/domain/roles";
import { api, apiPage } from "@/quan-tri/lib/api";
import type { Site } from "./types";

export type User = {
  id: string;
  email: string;
  /** các vai trò đang giữ (toàn hệ thống / theo CLB / theo dự án) */
  roles: { role: Role; scope: Scope; scope_id: string | null }[];
  /** được vào khu quản trị (/admin) */
  staff: boolean;
  /** quyền sửa nội dung website */
  cms: "owner" | "editor" | null;
  /** đang phụ trách ít nhất 1 sự kiện */
  owns_events: boolean;
  /** được quản lý Thư viện mở */
  library: boolean;
};

/** Người đang đăng nhập (chưa đăng nhập / phiên hết hạn → về /login) */
export const requireUser = cache(async () => {
  const user = await apiPage<User>("/api/auth/me");
  return { user };
});

/** Các site người này được sửa nội dung */
export const getMySites = cache(async () => {
  await requireUser();
  return api<Site[]>("/api/sites");
});

/** Site theo slug + vai trò của người đăng nhập + blueprint; không có quyền → 404 */
export const requireSite = cache(async (slug: string) => {
  const { user } = await requireUser();
  const { site, role } = await apiPage<{ site: Site; role: "owner" | "editor" }>(`/api/sites/${encodeURIComponent(slug)}`);
  return { user, site, role, blueprint: getBlueprint(site.blueprint) };
});
