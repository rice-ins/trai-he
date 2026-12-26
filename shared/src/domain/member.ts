import { z } from "zod";

/**
 * Thành viên và quan hệ thành viên – CLB (SRS 3.2). Dùng chung cho API (kiểm tra, đổi trạng thái) và web (form, nhãn).
 * Thông báo lỗi của các schema là MÃ (vd "fullName") để web hiện đúng ngôn ngữ.
 */
type L = { vi: string; en: string };

export const LEVELS = ["thcs", "thpt", "dai-hoc", "khac"] as const;
export const LEVEL_LABELS: Record<(typeof LEVELS)[number], L> = {
  thcs: { vi: "Trung học cơ sở", en: "Lower secondary school" },
  thpt: { vi: "Trung học phổ thông", en: "Upper secondary school" },
  "dai-hoc": { vi: "Đại học / Cao đẳng", en: "University / College" },
  khac: { vi: "Khác", en: "Other" },
};

/** 34 tỉnh, thành phố (từ 01/07/2025) */
export const PROVINCES = [
  "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Cần Thơ", "Đà Nẵng", "Đắk Lắk", "Điện Biên", "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Nội", "Hà Tĩnh",
  "Hải Phòng", "TP. Hồ Chí Minh", "Huế", "Hưng Yên", "Khánh Hòa", "Lai Châu", "Lạng Sơn", "Lào Cai", "Lâm Đồng", "Nghệ An", "Ninh Bình", "Phú Thọ",
  "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh", "Thái Nguyên", "Thanh Hóa", "Tuyên Quang", "Vĩnh Long",
] as const;

export const INTERESTS = ["nghien-cuu", "nghe-thuat", "doc-sach", "tinh-nguyen", "lanh-dao", "sang-tao"] as const;
export const INTEREST_LABELS: Record<(typeof INTERESTS)[number], L> = {
  "nghien-cuu": { vi: "Nghiên cứu khoa học", en: "Research" },
  "nghe-thuat": { vi: "Nghệ thuật", en: "Arts" },
  "doc-sach": { vi: "Đọc sách", en: "Reading" },
  "tinh-nguyen": { vi: "Tình nguyện", en: "Volunteering" },
  "lanh-dao": { vi: "Lãnh đạo", en: "Leadership" },
  "sang-tao": { vi: "Sáng tạo & khởi nghiệp", en: "Innovation & entrepreneurship" },
};

// ---------------------------------------------------------------- trạng thái tham gia CLB
/**
 * SRS 3.2B liệt kê 8 trạng thái. "Chưa xác thực email" là trạng thái của TÀI KHOẢN (users.email_verified_at),
 * "Được chấp nhận" và "Đang hoạt động" gộp làm một (duyệt xong là hoạt động ngay). Còn lại là 6 trạng thái dưới đây.
 */
export const MEMBERSHIP_STATUSES = ["pending", "need_info", "rejected", "active", "suspended", "left"] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];
export const MEMBERSHIP_LABELS: Record<MembershipStatus, L> = {
  pending: { vi: "Chờ duyệt", en: "Pending review" },
  need_info: { vi: "Yêu cầu bổ sung thông tin", en: "More information needed" },
  rejected: { vi: "Từ chối", en: "Declined" },
  active: { vi: "Đang hoạt động", en: "Active" },
  suspended: { vi: "Tạm khóa", en: "Suspended" },
  left: { vi: "Ngừng tham gia", en: "Left" },
};

export const MEMBERSHIP_ACTIONS = ["approve", "request_info", "reject", "resubmit", "suspend", "restore", "end", "leave", "reapply"] as const;
export type MembershipAction = (typeof MEMBERSHIP_ACTIONS)[number];
export const MEMBERSHIP_ACTION_LABELS: Record<MembershipAction, L> = {
  approve: { vi: "Chấp nhận", en: "Approve" },
  request_info: { vi: "Yêu cầu bổ sung", en: "Request more information" },
  reject: { vi: "Từ chối", en: "Decline" },
  resubmit: { vi: "Gửi lại", en: "Resubmit" },
  suspend: { vi: "Tạm khóa", en: "Suspend" },
  restore: { vi: "Mở khóa", en: "Restore" },
  end: { vi: "Chấm dứt tư cách thành viên", en: "End membership" },
  leave: { vi: "Rời câu lạc bộ", en: "Leave club" },
  reapply: { vi: "Đăng ký lại", en: "Apply again" },
};

type Rule = { from: readonly MembershipStatus[]; to: MembershipStatus; by: "staff" | "owner"; comment?: boolean };
/** Bảng chuyển trạng thái: ai làm được gì, từ đâu sang đâu, có buộc ghi lý do không */
export const MEMBERSHIP_RULES: Record<MembershipAction, Rule> = {
  approve: { from: ["pending", "need_info"], to: "active", by: "staff" },
  request_info: { from: ["pending"], to: "need_info", by: "staff", comment: true },
  reject: { from: ["pending", "need_info"], to: "rejected", by: "staff", comment: true },
  resubmit: { from: ["need_info"], to: "pending", by: "owner" },
  suspend: { from: ["active"], to: "suspended", by: "staff", comment: true },
  restore: { from: ["suspended"], to: "active", by: "staff" },
  end: { from: ["active", "suspended"], to: "left", by: "staff", comment: true },
  leave: { from: ["pending", "need_info", "active"], to: "left", by: "owner" },
  reapply: { from: ["rejected", "left"], to: "pending", by: "owner" },
};

export type MoveResult = { ok: true; to: MembershipStatus } | { ok: false; reason: "role" | "state" | "comment" };
/** Luật thuần: kiểm tra 1 thao tác có hợp lệ không (API gọi trước khi ghi; web dùng để chỉ hiện nút làm được) */
export function membershipMove(from: MembershipStatus, action: MembershipAction, actor: "staff" | "owner", comment = ""): MoveResult {
  const rule = MEMBERSHIP_RULES[action];
  if (!rule || rule.by !== actor) return { ok: false, reason: "role" };
  if (!rule.from.includes(from)) return { ok: false, reason: "state" };
  if (rule.comment && !comment.trim()) return { ok: false, reason: "comment" };
  return { ok: true, to: rule.to };
}
export const membershipActionsFor = (from: MembershipStatus, actor: "staff" | "owner") =>
  MEMBERSHIP_ACTIONS.filter((a) => MEMBERSHIP_RULES[a].by === actor && MEMBERSHIP_RULES[a].from.includes(from));

// ---------------------------------------------------------------- dữ liệu nhập
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE = /^[+\d][\d\s.-]{7,17}$/;
const OID = /^[a-f0-9]{24}$/;

/** Tuổi tính theo ngày (giờ Việt Nam không quan trọng ở mức ngày) */
export function ageOn(dob: string, today = new Date()) {
  const [y, m, d] = dob.split("-").map(Number);
  let age = today.getUTCFullYear() - y;
  if (today.getUTCMonth() + 1 < m || (today.getUTCMonth() + 1 === m && today.getUTCDate() < d)) age--;
  return age;
}
export const isMinor = (dob: string, today = new Date()) => DAY.test(dob) && ageOn(dob, today) < 18;

export const guardianSchema = z.object({
  full_name: z.string().trim().min(2, "guardianName").max(120, "guardianName"),
  relationship: z.string().trim().min(1, "guardianRelationship").max(60, "guardianRelationship"),
  phone: z.string().trim().regex(PHONE, "guardianPhone"),
  email: z.union([z.string().trim().regex(EMAIL, "guardianEmail"), z.literal("")]).default(""),
  /** phụ huynh / người giám hộ đồng ý cho con tham gia và cho xử lý dữ liệu cá nhân */
  consent: z.literal(true, { error: "guardianConsent" }),
});

/** Các trường hồ sơ thành viên tự sửa được */
export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "fullName").max(120, "fullName"),
  dob: z.string().regex(DAY, "dob").refine((v) => { const a = ageOn(v); return a >= 6 && a <= 100; }, "dob"),
  phone: z.union([z.string().trim().regex(PHONE, "phone"), z.literal("")]).default(""),
  school: z.string().trim().min(2, "school").max(200, "school"),
  level: z.enum(LEVELS, { error: "level" }),
  province: z.enum(PROVINCES, { error: "province" }),
  interests: z.array(z.enum(INTERESTS)).max(INTERESTS.length).default([]),
  bio: z.string().trim().max(1500, "bio").default(""),
});
export type ProfileInput = z.infer<typeof profileSchema>;

/** Form đăng ký tài khoản (SRS 3.2A). Dưới 18 tuổi → bắt buộc có thông tin phụ huynh / người giám hộ */
export const registerSchema = profileSchema
  .extend({
    email: z.string().trim().toLowerCase().regex(EMAIL, "email").max(200, "email"),
    password: z.string().min(8, "password").max(200, "password"),
    club_ids: z.array(z.string().regex(OID, "clubs")).min(1, "clubs").max(20, "clubs"),
    guardian: guardianSchema.nullish(),
    /** đồng ý với chính sách quyền riêng tư (NFR13) */
    consent: z.literal(true, { error: "consent" }),
    /** ngôn ngữ đang dùng → email gửi đúng ngôn ngữ */
    locale: z.enum(["vi", "en"]).default("vi"),
  })
  .superRefine((v, ctx) => {
    if (isMinor(v.dob) && !v.guardian) ctx.addIssue({ code: "custom", message: "guardianRequired", path: ["guardian"] });
  });
export type RegisterInput = z.infer<typeof registerSchema>;

/** Số trường đã điền / tổng số — "tiến trình hoàn thiện hồ sơ" trên dashboard thành viên */
export function profileCompleteness(p: Partial<Record<"full_name" | "dob" | "phone" | "school" | "level" | "province" | "bio" | "avatar", string>> & { interests?: readonly string[] }) {
  const checks = [p.full_name, p.dob, p.phone, p.school, p.level, p.province, p.bio, p.avatar, p.interests?.length ? "x" : ""];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
