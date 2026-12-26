import { z } from "zod";

/**
 * Dự án, kế hoạch hoạt động và nhiệm vụ (SRS 3.3, 3.4, 3.8). Dùng chung cho API (kiểm tra, đổi trạng thái) và web (nhãn, nút).
 * "Kế hoạch hoạt động" của CLB đi cùng một quy trình xem xét với dự án nên dùng chung bảng, phân biệt bằng `kind`.
 */
type L = { vi: string; en: string };

export const PROJECT_KINDS = ["project", "plan"] as const;
export type ProjectKind = (typeof PROJECT_KINDS)[number];
export const PROJECT_KIND_LABELS: Record<ProjectKind, L> = {
  project: { vi: "Dự án", en: "Project" },
  plan: { vi: "Kế hoạch hoạt động", en: "Activity plan" },
};

export const PROJECT_STATUSES = ["draft", "board_review", "riva_review", "revision", "approved", "running", "reporting", "completed", "rejected", "cancelled"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export const PROJECT_LABELS: Record<ProjectStatus, L> = {
  draft: { vi: "Bản nháp", en: "Draft" },
  board_review: { vi: "Ban điều hành xem xét", en: "Board review" },
  riva_review: { vi: "Gửi RIVA xem xét", en: "RIVA review" },
  revision: { vi: "Yêu cầu chỉnh sửa", en: "Revision required" },
  approved: { vi: "Đã phê duyệt", en: "Approved" },
  running: { vi: "Đang triển khai", en: "In progress" },
  reporting: { vi: "Chờ nghiệm thu", en: "Awaiting acceptance" },
  completed: { vi: "Đã nghiệm thu", en: "Completed" },
  rejected: { vi: "Không chấp thuận", en: "Not approved" },
  cancelled: { vi: "Đã hủy", en: "Cancelled" },
};
/** Trạng thái được hiện trên trang công khai (khi dự án đặt "Công khai") */
export const PROJECT_PUBLIC_STATUSES: readonly ProjectStatus[] = ["approved", "running", "reporting", "completed"];

/** Kết quả xem xét của RIVA (SRS 3.8) */
export const RIVA_STATUSES = ["none", "pending", "agreed", "feedback", "declined"] as const;
export type RivaStatus = (typeof RIVA_STATUSES)[number];
export const RIVA_LABELS: Record<RivaStatus, L> = {
  none: { vi: "Không cần RIVA xem xét", en: "No RIVA review needed" },
  pending: { vi: "Chưa xem xét", en: "Not reviewed yet" },
  agreed: { vi: "Đồng ý", en: "Agreed" },
  feedback: { vi: "Góp ý chỉnh sửa", en: "Changes suggested" },
  declined: { vi: "Không chấp thuận", en: "Declined" },
};

/** Ai đang thao tác: lead = chủ nhiệm / phó chủ nhiệm CLB chủ trì hoặc trưởng dự án; board = Super Admin / Ban điều hành; riva = Đại diện RIVA */
export type ProjectActor = "lead" | "board" | "riva";
export const PROJECT_ACTIONS = ["submit", "board_approve", "board_revise", "board_reject", "riva_agree", "riva_feedback", "riva_decline", "start", "report", "accept", "return", "cancel"] as const;
export type ProjectAction = (typeof PROJECT_ACTIONS)[number];
export const PROJECT_ACTION_LABELS: Record<ProjectAction, L> = {
  submit: { vi: "Gửi Ban điều hành xem xét", en: "Submit for board review" },
  board_approve: { vi: "Đủ điều kiện", en: "Approve" },
  board_revise: { vi: "Yêu cầu chỉnh sửa", en: "Request changes" },
  board_reject: { vi: "Không chấp thuận", en: "Reject" },
  riva_agree: { vi: "RIVA đồng ý", en: "RIVA agrees" },
  riva_feedback: { vi: "RIVA góp ý chỉnh sửa", en: "RIVA suggests changes" },
  riva_decline: { vi: "RIVA không chấp thuận", en: "RIVA declines" },
  start: { vi: "Bắt đầu triển khai", en: "Start" },
  report: { vi: "Nộp báo cáo kết quả", en: "Submit final report" },
  accept: { vi: "Nghiệm thu", en: "Accept" },
  return: { vi: "Trả lại để bổ sung", en: "Return for more work" },
  cancel: { vi: "Hủy", en: "Cancel" },
};

type PRule = { from: readonly ProjectStatus[]; to: ProjectStatus; by: readonly ProjectActor[]; comment?: boolean };
/**
 * Bảng chuyển trạng thái. `board_approve` là trường hợp riêng: dự án cần RIVA xem xét thì sang `riva_review` (TC09),
 * không cần thì sang `approved` ngay (TC10) — xem projectMove.
 */
export const PROJECT_RULES: Record<ProjectAction, PRule> = {
  submit: { from: ["draft", "revision"], to: "board_review", by: ["lead", "board"] }, // Ban điều hành tự lập đề xuất thì cũng gửi được
  board_approve: { from: ["board_review"], to: "approved", by: ["board"] },
  board_revise: { from: ["board_review"], to: "revision", by: ["board"], comment: true },
  board_reject: { from: ["board_review"], to: "rejected", by: ["board"], comment: true },
  riva_agree: { from: ["riva_review"], to: "approved", by: ["riva"] },
  riva_feedback: { from: ["riva_review"], to: "revision", by: ["riva"], comment: true },
  riva_decline: { from: ["riva_review"], to: "rejected", by: ["riva"], comment: true },
  start: { from: ["approved"], to: "running", by: ["lead", "board"] },
  report: { from: ["running"], to: "reporting", by: ["lead"], comment: true },
  accept: { from: ["reporting"], to: "completed", by: ["board"] },
  return: { from: ["reporting"], to: "running", by: ["board"], comment: true },
  cancel: { from: ["draft", "revision", "board_review", "approved", "running"], to: "cancelled", by: ["lead", "board"], comment: true },
};

export type ProjectMove = { ok: true; to: ProjectStatus; riva: RivaStatus | null } | { ok: false; reason: "role" | "state" | "comment" };
/** Luật thuần. `riva` trong kết quả = giá trị mới của riva_status (null = giữ nguyên) */
export function projectMove(from: ProjectStatus, action: ProjectAction, actors: readonly ProjectActor[], needsRiva: boolean, comment = ""): ProjectMove {
  const rule = PROJECT_RULES[action];
  if (!rule || !rule.by.some((a) => actors.includes(a))) return { ok: false, reason: "role" };
  if (!rule.from.includes(from)) return { ok: false, reason: "state" };
  if (rule.comment && !comment.trim()) return { ok: false, reason: "comment" };
  if (action === "board_approve") return needsRiva ? { ok: true, to: "riva_review", riva: "pending" } : { ok: true, to: "approved", riva: "none" };
  const riva: RivaStatus | null = action === "riva_agree" ? "agreed" : action === "riva_feedback" ? "feedback" : action === "riva_decline" ? "declined" : null;
  return { ok: true, to: rule.to, riva };
}
export const projectActionsFor = (from: ProjectStatus, actors: readonly ProjectActor[]) =>
  PROJECT_ACTIONS.filter((a) => PROJECT_RULES[a].from.includes(from) && PROJECT_RULES[a].by.some((x) => actors.includes(x)));

export const VISIBILITIES = ["internal", "public"] as const;
export const VISIBILITY_LABELS: Record<(typeof VISIBILITIES)[number], L> = { internal: { vi: "Nội bộ", en: "Internal" }, public: { vi: "Công khai", en: "Public" } };

// ---------------------------------------------------------------- nhiệm vụ
/** "Quá hạn" không lưu: tính khi đọc (taskOverdue) để không cần job đổi trạng thái */
export const TASK_STATUSES = ["todo", "doing", "review", "changes", "done", "cancelled"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export const TASK_LABELS: Record<TaskStatus | "overdue", L> = {
  todo: { vi: "Chưa bắt đầu", en: "Not started" },
  doing: { vi: "Đang thực hiện", en: "In progress" },
  review: { vi: "Chờ kiểm tra", en: "Awaiting review" },
  changes: { vi: "Yêu cầu chỉnh sửa", en: "Changes requested" },
  done: { vi: "Hoàn thành", en: "Done" },
  cancelled: { vi: "Hủy", en: "Cancelled" },
  overdue: { vi: "Quá hạn", en: "Overdue" },
};
export const PRIORITIES = ["low", "normal", "high"] as const;
export const PRIORITY_LABELS: Record<(typeof PRIORITIES)[number], L> = { low: { vi: "Thấp", en: "Low" }, normal: { vi: "Bình thường", en: "Normal" }, high: { vi: "Cao", en: "High" } };

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD */
export const todayVN = (now = new Date()) => new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
export const taskOverdue = (t: { status: string; due_date?: string | null }, today = todayVN()) =>
  !!t.due_date && t.due_date < today && (t.status === "todo" || t.status === "doing" || t.status === "changes");
/** Trạng thái để hiển thị: quá hạn đè lên trạng thái đang làm */
export const taskDisplayStatus = (t: { status: string; due_date?: string | null }, today = todayVN()) => (taskOverdue(t, today) ? "overdue" : (t.status as TaskStatus));

/** assignee = người thực hiện; reviewer = người giao việc, trưởng dự án hoặc người quản lý dự án */
export type TaskActor = "assignee" | "reviewer";
export const TASK_ACTIONS = ["start", "submit", "approve", "request_changes", "cancel", "reopen"] as const;
export type TaskAction = (typeof TASK_ACTIONS)[number];
export const TASK_ACTION_LABELS: Record<TaskAction, L> = {
  start: { vi: "Bắt đầu làm", en: "Start" },
  submit: { vi: "Gửi sản phẩm", en: "Submit work" },
  approve: { vi: "Xác nhận hoàn thành", en: "Confirm done" },
  request_changes: { vi: "Yêu cầu chỉnh sửa", en: "Request changes" },
  cancel: { vi: "Hủy nhiệm vụ", en: "Cancel task" },
  reopen: { vi: "Mở lại", en: "Reopen" },
};
type TRule = { from: readonly TaskStatus[]; to: TaskStatus; by: TaskActor; comment?: boolean };
export const TASK_RULES: Record<TaskAction, TRule> = {
  start: { from: ["todo", "changes"], to: "doing", by: "assignee" },
  submit: { from: ["todo", "doing", "changes"], to: "review", by: "assignee", comment: true }, // comment = kết quả đầu ra
  approve: { from: ["review"], to: "done", by: "reviewer" },
  request_changes: { from: ["review"], to: "changes", by: "reviewer", comment: true },
  cancel: { from: ["todo", "doing", "review", "changes"], to: "cancelled", by: "reviewer" },
  reopen: { from: ["cancelled", "done"], to: "todo", by: "reviewer" },
};
export type TaskMove = { ok: true; to: TaskStatus } | { ok: false; reason: "role" | "state" | "comment" };
export function taskMove(from: TaskStatus, action: TaskAction, actors: readonly TaskActor[], comment = ""): TaskMove {
  const rule = TASK_RULES[action];
  if (!rule || !actors.includes(rule.by)) return { ok: false, reason: "role" };
  if (!rule.from.includes(from)) return { ok: false, reason: "state" };
  if (rule.comment && !comment.trim()) return { ok: false, reason: "comment" };
  return { ok: true, to: rule.to };
}
export const taskActionsFor = (from: TaskStatus, actors: readonly TaskActor[]) => TASK_ACTIONS.filter((a) => TASK_RULES[a].from.includes(from) && actors.includes(TASK_RULES[a].by));

// ---------------------------------------------------------------- dữ liệu nhập
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const OID = /^[a-f0-9]{24}$/;
const text = (max: number) => z.string().trim().max(max).default("");
const need = (max: number, msg: string) => z.string().trim().min(1, msg).max(max, msg);
const optId = z.union([z.string().regex(OID), z.literal("")]).default("");

export const projectSchema = z
  .object({
    kind: z.enum(PROJECT_KINDS).default("project"),
    name_vi: need(200, "Cần nhập tên"),
    name_en: text(200),
    club_id: z.string().regex(OID, "Chọn CLB chủ trì"),
    partner_club_ids: z.array(z.string().regex(OID)).max(20).default([]),
    lead_id: z.string().regex(OID, "Chọn trưởng dự án"),
    advisor_id: optId,
    goals: need(5000, "Cần nhập mục tiêu"),
    content: need(20000, "Cần nhập nội dung"),
    beneficiaries: text(2000),
    start_date: z.string().regex(DAY, "Cần nhập ngày bắt đầu"),
    end_date: z.string().regex(DAY, "Cần nhập ngày kết thúc dự kiến"),
    budget: text(500),
    outputs: need(5000, "Cần nhập chỉ tiêu đầu ra"),
    visibility: z.enum(VISIBILITIES).default("internal"),
    needs_riva_review: z.boolean().default(false),
  })
  .refine((v) => v.end_date >= v.start_date, { message: "Ngày kết thúc phải sau ngày bắt đầu", path: ["end_date"] });
export type ProjectInput = z.infer<typeof projectSchema>;

export const taskSchema = z
  .object({
    title: need(200, "Cần nhập tên nhiệm vụ"),
    assignee_id: z.string().regex(OID, "Chọn người thực hiện"),
    start_date: z.union([z.string().regex(DAY), z.literal("")]).default(""),
    due_date: z.string().regex(DAY, "Cần nhập hạn hoàn thành"),
    priority: z.enum(PRIORITIES).default("normal"),
    description: text(5000),
  })
  .refine((v) => !v.start_date || v.due_date >= v.start_date, { message: "Hạn hoàn thành phải sau ngày bắt đầu", path: ["due_date"] });
export type TaskInput = z.infer<typeof taskSchema>;
