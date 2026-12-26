import { z } from "zod";

/** Hồ sơ năng lực (SRS 3.7): nội dung, 7 trạng thái xác thực, minh chứng. Dùng chung cho API và web */
type L = { vi: string; en: string };

/** Nhóm thành viên tự thêm nội dung. Ba nhóm còn lại của SRS (Personal Profile, Club Membership, Evidence) lấy từ hồ sơ, CLB và tệp minh chứng */
export const PORTFOLIO_CATEGORIES = ["research", "arts", "community", "leadership", "innovation", "events", "awards", "certificates"] as const;
export type PortfolioCategory = (typeof PORTFOLIO_CATEGORIES)[number];
export const PORTFOLIO_CATEGORY_LABELS: Record<PortfolioCategory, L> = {
  research: { vi: "Nghiên cứu", en: "Research" },
  arts: { vi: "Nghệ thuật", en: "Arts" },
  community: { vi: "Hoạt động cộng đồng", en: "Community service" },
  leadership: { vi: "Lãnh đạo", en: "Leadership" },
  innovation: { vi: "Sáng tạo", en: "Innovation" },
  events: { vi: "Hội thảo, workshop, cuộc thi", en: "Events" },
  awards: { vi: "Giải thưởng", en: "Awards" },
  certificates: { vi: "Chứng nhận", en: "Certificates" },
};

export const PORTFOLIO_STATUSES = ["draft", "self_declared", "submitted", "under_review", "verified", "rejected", "revision"] as const;
export type PortfolioStatus = (typeof PORTFOLIO_STATUSES)[number];
export const PORTFOLIO_LABELS: Record<PortfolioStatus, L> = {
  draft: { vi: "Nháp", en: "Draft" },
  self_declared: { vi: "Tự khai", en: "Self-declared" },
  submitted: { vi: "Đã gửi xác nhận", en: "Submitted" },
  under_review: { vi: "Đang kiểm tra", en: "Under review" },
  verified: { vi: "Đã xác nhận", en: "Verified" },
  rejected: { vi: "Không được xác nhận", en: "Not verified" },
  revision: { vi: "Yêu cầu bổ sung", en: "Revision required" },
};
/** Trạng thái chủ hồ sơ còn sửa được nội dung và minh chứng. Đã gửi hoặc đã xác nhận thì phải rút về trước */
export const PORTFOLIO_EDITABLE: readonly PortfolioStatus[] = ["draft", "self_declared", "rejected", "revision"];
/** Trạng thái được phép đặt công khai */
export const PORTFOLIO_SHAREABLE: readonly PortfolioStatus[] = ["self_declared", "submitted", "under_review", "verified"];

export type PortfolioActor = "owner" | "reviewer";
export const PORTFOLIO_ACTIONS = ["declare", "submit", "withdraw", "review", "verify", "revise", "reject"] as const;
export type PortfolioAction = (typeof PORTFOLIO_ACTIONS)[number];
export const PORTFOLIO_ACTION_LABELS: Record<PortfolioAction, L> = {
  declare: { vi: "Lưu là tự khai", en: "Mark as self-declared" },
  submit: { vi: "Gửi xác nhận", en: "Submit for verification" },
  withdraw: { vi: "Rút về để sửa", en: "Withdraw to edit" },
  review: { vi: "Tiếp nhận kiểm tra", en: "Start review" },
  verify: { vi: "Xác nhận", en: "Verify" },
  revise: { vi: "Yêu cầu bổ sung", en: "Request changes" },
  reject: { vi: "Từ chối", en: "Reject" },
};
type Rule = { from: readonly PortfolioStatus[]; to: PortfolioStatus; by: PortfolioActor; comment?: boolean; evidence?: boolean };
/** Chỉ "reviewer" có đường tới verified → chủ hồ sơ không tự xác nhận được (TC06) */
export const PORTFOLIO_RULES: Record<PortfolioAction, Rule> = {
  declare: { from: ["draft"], to: "self_declared", by: "owner" },
  submit: { from: ["draft", "self_declared", "rejected", "revision"], to: "submitted", by: "owner", evidence: true },
  withdraw: { from: ["submitted", "verified"], to: "self_declared", by: "owner" },
  review: { from: ["submitted"], to: "under_review", by: "reviewer" },
  verify: { from: ["submitted", "under_review"], to: "verified", by: "reviewer", evidence: true },
  revise: { from: ["submitted", "under_review"], to: "revision", by: "reviewer", comment: true },
  reject: { from: ["submitted", "under_review"], to: "rejected", by: "reviewer", comment: true },
};
export type PortfolioMove = { ok: true; to: PortfolioStatus } | { ok: false; reason: "role" | "state" | "comment" | "evidence" };
export function portfolioMove(from: PortfolioStatus, action: PortfolioAction, actor: PortfolioActor, evidenceCount: number, comment = ""): PortfolioMove {
  const rule = PORTFOLIO_RULES[action];
  if (!rule || rule.by !== actor) return { ok: false, reason: "role" };
  if (!rule.from.includes(from)) return { ok: false, reason: "state" };
  if (rule.evidence && evidenceCount === 0) return { ok: false, reason: "evidence" };
  if (rule.comment && !comment.trim()) return { ok: false, reason: "comment" };
  return { ok: true, to: rule.to };
}
export const portfolioActionsFor = (from: PortfolioStatus, actor: PortfolioActor) => PORTFOLIO_ACTIONS.filter((a) => PORTFOLIO_RULES[a].by === actor && PORTFOLIO_RULES[a].from.includes(from));

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const OID = /^[a-f0-9]{24}$/;
const optDay = z.union([z.string().regex(DAY, "date"), z.literal("")]).default("");
const optId = z.union([z.string().regex(OID), z.literal("")]).default("");
/** Thông báo lỗi là MÃ để web hiện đúng ngôn ngữ */
export const portfolioSchema = z
  .object({
    category: z.enum(PORTFOLIO_CATEGORIES, { error: "category" }),
    title: z.string().trim().min(3, "title").max(200, "title"),
    role: z.string().trim().max(200).default(""),
    description: z.string().trim().max(5000).default(""),
    start_date: optDay,
    end_date: optDay,
    club_id: optId,
    /** hoạt động liên quan (dự án mình tham gia / sự kiện mình đã điểm danh) */
    project_id: optId,
    event_id: optId,
  })
  .refine((v) => !v.start_date || !v.end_date || v.end_date >= v.start_date, { message: "date", path: ["end_date"] });
export type PortfolioInput = z.infer<typeof portfolioSchema>;
export const MAX_EVIDENCE = 10;

// ---------------------------------------------------------------- yêu cầu dùng nhận diện RIVA (RIVA08)
export const BRAND_STATUSES = ["pending", "approved", "declined"] as const;
export const BRAND_LABELS: Record<(typeof BRAND_STATUSES)[number], L> = { pending: { vi: "Chờ RIVA duyệt", en: "Pending" }, approved: { vi: "Được phép dùng", en: "Approved" }, declined: { vi: "Không được dùng", en: "Declined" } };
