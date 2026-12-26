/**
 * Vai trò và phạm vi (SRS mục 2.2). Một tài khoản có nhiều dòng gán vai trò:
 * - global: toàn hệ thống
 * - club: chỉ có hiệu lực trong 1 CLB (scope_id = id CLB)
 * - project: chỉ có hiệu lực trong 1 dự án (scope_id = id dự án)
 */
export const GLOBAL_ROLES = ["super_admin", "board", "riva_rep", "partner"] as const;
export const CLUB_ROLES = ["club_leader", "club_vice", "advisor", "member"] as const;
export const PROJECT_ROLES = ["project_lead"] as const;
export const ROLES = [...GLOBAL_ROLES, ...CLUB_ROLES, ...PROJECT_ROLES] as const;

export type GlobalRole = (typeof GLOBAL_ROLES)[number];
export type ClubRole = (typeof CLUB_ROLES)[number];
export type ProjectRole = (typeof PROJECT_ROLES)[number];
export type Role = (typeof ROLES)[number];

export const SCOPES = ["global", "club", "project"] as const;
export type Scope = (typeof SCOPES)[number];

export const scopeOf = (role: Role): Scope =>
  (GLOBAL_ROLES as readonly string[]).includes(role) ? "global" : (CLUB_ROLES as readonly string[]).includes(role) ? "club" : "project";

export const ROLE_LABELS: Record<Role, { vi: string; en: string }> = {
  super_admin: { vi: "Super Admin", en: "Super Admin" },
  board: { vi: "Ban điều hành", en: "Executive Board" },
  riva_rep: { vi: "Đại diện RIVA", en: "RIVA Representative" },
  partner: { vi: "Đối tác", en: "Partner" },
  club_leader: { vi: "Chủ nhiệm CLB", en: "Club Leader" },
  club_vice: { vi: "Phó chủ nhiệm", en: "Vice Leader" },
  advisor: { vi: "Cố vấn chuyên môn", en: "Advisor" },
  member: { vi: "Thành viên", en: "Member" },
  project_lead: { vi: "Trưởng dự án", en: "Project Lead" },
};

/** Vai trò được vào khu vực quản trị (/admin) */
export const STAFF_ROLES: readonly Role[] = ["super_admin", "board", "riva_rep", "club_leader", "club_vice", "advisor", "project_lead"];

/** Quyền sửa nội dung website (CMS): super_admin = owner, board = editor */
export const cmsRoleOf = (roles: readonly string[]): "owner" | "editor" | undefined =>
  roles.includes("super_admin") ? "owner" : roles.includes("board") ? "editor" : undefined;

export const LOCALES = ["vi", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export type I18nText = { vi: string; en: string };
/** Lấy chữ theo ngôn ngữ; bản tiếng Anh trống thì dùng tiếng Việt */
export const t = (v: Partial<I18nText> | string | null | undefined, locale: Locale): string =>
  typeof v === "string" ? v : (v?.[locale] || v?.vi || "");

/** 6 CLB khởi tạo (SRS mục 1.3) — Ban quản trị thêm / sửa / tạm dừng trong trang quản trị, không cần sửa code */
export const INITIAL_CLUBS = [
  { club_code: "CLUB01", slug: "nghien-cuu-khoa-hoc", name_vi: "CLB Nghiên cứu khoa học", name_en: "Research & Innovation Club" },
  { club_code: "CLUB02", slug: "nghe-thuat", name_vi: "CLB Nghệ thuật", name_en: "Arts & Creativity Club" },
  { club_code: "CLUB03", slug: "thu-vien-mo", name_vi: "CLB Thư viện mở", name_en: "Open Library Club" },
  { club_code: "CLUB04", slug: "tinh-nguyen-vien", name_vi: "CLB Tình nguyện viên", name_en: "Volunteer & Community Club" },
  { club_code: "CLUB05", slug: "lanh-dao-tre", name_vi: "CLB Lãnh đạo trẻ", name_en: "Young Leaders Club" },
  { club_code: "CLUB06", slug: "sang-tao-khoi-nghiep", name_vi: "CLB Sáng tạo và Khởi nghiệp", name_en: "Innovation & Entrepreneurship Club" },
] as const;
