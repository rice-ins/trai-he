import "server-only";
import { cache } from "react";
import { findSection, getBlueprint } from "@clb/shared/blueprints";
import { ROLE_LABELS, ROLES } from "@clb/shared/domain/roles";
import { getMySites, requireUser, type User } from "@/quan-tri/lib/data/session";

/** Tên icon (component lucide không truyền được từ server sang client) */
export type IconName = "home" | "globe" | "clubs" | "members" | "roles" | "history" | "projects" | "tasks" | "riva" | "events" | "library" | "evidence" | "reports" | "brand";

export type NavItem = { href: string; label: string; icon?: IconName; exact?: boolean };
export type SiteNav = { slug: string; name: string; icon: IconName; url: string; groups: { label: string; items: NavItem[] }[] };
export type ShellNav = {
  user: { name: string; role: string };
  /** các module nghiệp vụ (thành viên, CLB, dự án, sự kiện…) — thêm dần theo từng đợt, hiện theo vai trò */
  modules: { title: string; items: NavItem[] }[];
  /** module Website: nội dung trang công khai mình được sửa */
  sites: SiteNav[];
};

/** Người quản lý thành viên: Super Admin, Ban điều hành, chủ nhiệm / phó chủ nhiệm CLB */
export const managesMembers = (user: User) => !!user.cms || user.roles.some((r) => r.role === "club_leader" || r.role === "club_vice");

function staffModules(user: User): ShellNav["modules"] {
  const global = !!user.cms; // Super Admin / Ban điều hành
  const has = (...roles: string[]) => user.roles.some((r) => roles.includes(r.role));
  // dự án: người quản lý CLB, cố vấn, trưởng dự án, Đại diện RIVA (API lọc đúng phần mỗi người được xem)
  const projects = global || has("club_leader", "club_vice", "advisor", "project_lead", "riva_rep");
  const items: NavItem[] = [
    ...(managesMembers(user) ? [{ href: "/admin/thanh-vien", label: "Thành viên", icon: "members" as const }] : []),
    ...(managesMembers(user) ? [{ href: "/admin/cau-lac-bo", label: "Câu lạc bộ", icon: "clubs" as const }] : []),
    ...(projects ? [{ href: "/admin/du-an", label: "Dự án & kế hoạch", icon: "projects" as const }] : []),
    ...(global || has("club_leader", "club_vice", "project_lead") ? [{ href: "/admin/nhiem-vu", label: "Nhiệm vụ", icon: "tasks" as const }] : []),
    ...(managesMembers(user) || user.owns_events ? [{ href: "/admin/su-kien", label: "Sự kiện", icon: "events" as const }] : []),
    ...(user.library ? [{ href: "/admin/thu-vien", label: "Thư viện mở", icon: "library" as const }] : []),
    ...(global || has("club_leader", "club_vice", "advisor", "project_lead") ? [{ href: "/admin/minh-chung", label: "Hồ sơ & minh chứng", icon: "evidence" as const }] : []),
    ...(managesMembers(user) || has("riva_rep") ? [{ href: "/admin/bao-cao", label: "Báo cáo", icon: "reports" as const }] : []),
  ];
  const riva: NavItem[] = [
    ...(has("riva_rep") ? [{ href: "/admin/du-an?riva=pending", label: "Chờ RIVA xem xét", icon: "riva" as const }] : []),
    ...(global || has("riva_rep") ? [{ href: "/admin/riva", label: "Hồ sơ bảo trợ, cố vấn", icon: "riva" as const, exact: true }] : []),
    ...(managesMembers(user) || has("riva_rep") ? [{ href: "/admin/riva/nhan-dien", label: "Dùng tên, logo RIVA", icon: "brand" as const }] : []),
  ];
  const system: NavItem[] = global
    ? [
        { href: "/admin/phan-quyen", label: "Phân quyền", icon: "roles" },
        { href: "/admin/nhat-ky", label: "Nhật ký hệ thống", icon: "history" },
      ]
    : [];
  return [...(items.length ? [{ title: "Câu lạc bộ", items }] : []), ...(riva.length ? [{ title: "Bảo trợ RIVA", items: riva }] : []), ...(system.length ? [{ title: "Hệ thống", items: system }] : [])];
}

/** Menu chung của khu quản trị: dựng 1 lần mỗi request. Menu chỉ để điều hướng — quyền thật kiểm tra ở API */
export const getShellNav = cache(async (): Promise<ShellNav> => {
  const [{ user }, sites] = await Promise.all([requireUser(), getMySites()]);
  // vai trò cao nhất đang giữ (thứ tự trong ROLES: toàn hệ thống → CLB → dự án)
  const top = ROLES.find((r) => user.roles.some((x) => x.role === r));

  return {
    user: { name: user.email, role: top ? ROLE_LABELS[top].vi : "Thành viên" },
    modules: staffModules(user),
    sites: sites.map((site) => {
      const blueprint = getBlueprint(site.blueprint);
      const base = `/admin/${site.slug}`;
      return {
        slug: site.slug,
        name: site.name,
        icon: "globe",
        url: site.site_url.split(",")[0]?.trim() ?? "",
        groups: [
          {
            label: "Tổng quan",
            items: [
              { href: base, label: "Tổng quan", exact: true },
              { href: `${base}/dang-ky`, label: "Liên hệ nhận được" },
            ],
          },
          ...blueprint.nav.map((g) => ({
            label: g.label,
            items: g.items.flatMap((k) => {
              const s = findSection(blueprint, k);
              return s ? [{ href: `${base}/${k}`, label: s.def.label }] : [];
            }),
          })),
          {
            label: "Quản lý",
            items: [
              { href: `${base}/thanh-vien`, label: "Người sửa nội dung" },
              ...(site.role === "owner" ? [{ href: `${base}/cai-dat`, label: "Cài đặt site" }] : []),
            ],
          },
        ],
      };
    }),
  };
});
