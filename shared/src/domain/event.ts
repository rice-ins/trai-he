import { z } from "zod";

/** Sự kiện (SRS 3.5): trạng thái, đăng ký, điểm danh, khảo sát. Dùng chung cho API và web */
type L = { vi: string; en: string };

export const EVENT_TYPES = ["workshop", "seminar", "competition", "exhibition", "volunteer", "meeting", "reading", "other"] as const;
export type EventType = (typeof EVENT_TYPES)[number];
export const EVENT_TYPE_LABELS: Record<EventType, L> = {
  workshop: { vi: "Workshop", en: "Workshop" },
  seminar: { vi: "Hội thảo", en: "Seminar" },
  competition: { vi: "Cuộc thi", en: "Competition" },
  exhibition: { vi: "Triển lãm, biểu diễn", en: "Exhibition, performance" },
  volunteer: { vi: "Hoạt động tình nguyện", en: "Volunteering" },
  meeting: { vi: "Sinh hoạt câu lạc bộ", en: "Club meeting" },
  reading: { vi: "Đọc sách nhóm", en: "Reading group" },
  other: { vi: "Khác", en: "Other" },
};
export const EVENT_FORMATS = ["offline", "online"] as const;
export const EVENT_FORMAT_LABELS: Record<(typeof EVENT_FORMATS)[number], L> = { offline: { vi: "Trực tiếp", en: "In person" }, online: { vi: "Trực tuyến", en: "Online" } };
/** members = chỉ thành viên; public = ai cũng đăng ký được (khách không cần tài khoản) */
export const EVENT_AUDIENCES = ["members", "public"] as const;
export const EVENT_AUDIENCE_LABELS: Record<(typeof EVENT_AUDIENCES)[number], L> = { members: { vi: "Thành viên", en: "Members" }, public: { vi: "Công chúng", en: "Open to everyone" } };

export const EVENT_STATUSES = ["draft", "pending", "approved", "ongoing", "ended", "cancelled"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];
export const EVENT_LABELS: Record<EventStatus, L> = {
  draft: { vi: "Nháp", en: "Draft" },
  pending: { vi: "Chờ duyệt", en: "Pending approval" },
  approved: { vi: "Đã duyệt", en: "Approved" },
  ongoing: { vi: "Đang diễn ra", en: "Happening now" },
  ended: { vi: "Kết thúc", en: "Ended" },
  cancelled: { vi: "Hủy", en: "Cancelled" },
};
/** Hiện trên trang công khai */
export const EVENT_PUBLIC_STATUSES: readonly EventStatus[] = ["approved", "ongoing", "ended"];

/** lead = chủ nhiệm / phó chủ nhiệm CLB tổ chức hoặc người phụ trách sự kiện; board = Super Admin / Ban điều hành */
export type EventActor = "lead" | "board";
export const EVENT_ACTIONS = ["submit", "approve", "return", "start", "finish", "cancel"] as const;
export type EventAction = (typeof EVENT_ACTIONS)[number];
export const EVENT_ACTION_LABELS: Record<EventAction, L> = {
  submit: { vi: "Gửi duyệt", en: "Submit for approval" },
  approve: { vi: "Duyệt và công khai", en: "Approve and publish" },
  return: { vi: "Trả lại để sửa", en: "Return for changes" },
  start: { vi: "Bắt đầu sự kiện (mở điểm danh)", en: "Start event (open check-in)" },
  finish: { vi: "Kết thúc sự kiện", en: "End event" },
  cancel: { vi: "Hủy sự kiện", en: "Cancel event" },
};
type Rule = { from: readonly EventStatus[]; to: EventStatus; by: readonly EventActor[]; comment?: boolean };
export const EVENT_RULES: Record<EventAction, Rule> = {
  submit: { from: ["draft"], to: "pending", by: ["lead", "board"] },
  approve: { from: ["pending"], to: "approved", by: ["board"] },
  return: { from: ["pending"], to: "draft", by: ["board"], comment: true },
  start: { from: ["approved"], to: "ongoing", by: ["lead", "board"] },
  finish: { from: ["ongoing"], to: "ended", by: ["lead", "board"] },
  cancel: { from: ["draft", "pending", "approved", "ongoing"], to: "cancelled", by: ["lead", "board"], comment: true },
};
export type EventMove = { ok: true; to: EventStatus } | { ok: false; reason: "role" | "state" | "comment" };
export function eventMove(from: EventStatus, action: EventAction, actors: readonly EventActor[], comment = ""): EventMove {
  const rule = EVENT_RULES[action];
  if (!rule || !rule.by.some((a) => actors.includes(a))) return { ok: false, reason: "role" };
  if (!rule.from.includes(from)) return { ok: false, reason: "state" };
  if (rule.comment && !comment.trim()) return { ok: false, reason: "comment" };
  return { ok: true, to: rule.to };
}
export const eventActionsFor = (from: EventStatus, actors: readonly EventActor[]) => EVENT_ACTIONS.filter((a) => EVENT_RULES[a].from.includes(from) && EVENT_RULES[a].by.some((x) => actors.includes(x)));

/** Đăng ký tham gia. pending và confirmed đều giữ 1 chỗ; rejected và cancelled thì trả chỗ */
export const REGISTRATION_STATUSES = ["pending", "confirmed", "rejected", "cancelled"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];
export const REGISTRATION_LABELS: Record<RegistrationStatus, L> = {
  pending: { vi: "Chờ duyệt", en: "Pending" },
  confirmed: { vi: "Đã xác nhận", en: "Confirmed" },
  rejected: { vi: "Từ chối", en: "Declined" },
  cancelled: { vi: "Đã hủy đăng ký", en: "Cancelled" },
};

type Openable = { status: string; registration_open?: boolean | null; register_deadline?: string | Date | null; starts_at?: string | Date | null; capacity?: number | null; taken?: number | null };
/** Vì sao chưa / không đăng ký được — mã để web hiện đúng ngôn ngữ; "" = đang mở */
export function registrationBlock(e: Openable, now = new Date()): "" | "closed" | "deadline" | "full" {
  if (e.status !== "approved" || !e.registration_open) return "closed";
  const end = e.register_deadline ?? e.starts_at;
  if (end && new Date(end) < now) return "deadline";
  if ((e.capacity ?? 0) > 0 && (e.taken ?? 0) >= (e.capacity ?? 0)) return "full";
  return "";
}

const OID = /^[a-f0-9]{24}$/;
/** "2027-01-20T08:00" nhập theo giờ Việt Nam (UTC+7, không đổi giờ mùa hè) */
const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
export const vnToDate = (v: string) => new Date(`${v}:00+07:00`);
export const dateToVn = (d: string | Date | null | undefined) => (d ? new Date(new Date(d).getTime() + 7 * 3600_000).toISOString().slice(0, 16) : "");
const text = (max: number) => z.string().trim().max(max).default("");

export const eventSchema = z
  .object({
    name_vi: z.string().trim().min(1, "Cần nhập tên sự kiện").max(200),
    name_en: text(200),
    type: z.enum(EVENT_TYPES).default("other"),
    club_id: z.string().regex(OID, "Chọn CLB tổ chức"),
    owner_id: z.string().regex(OID, "Chọn người phụ trách"),
    project_id: z.union([z.string().regex(OID), z.literal("")]).default(""),
    starts_at: z.string().regex(LOCAL, "Cần nhập thời gian bắt đầu"),
    ends_at: z.string().regex(LOCAL, "Cần nhập thời gian kết thúc"),
    register_deadline: z.union([z.string().regex(LOCAL), z.literal("")]).default(""),
    format: z.enum(EVENT_FORMATS).default("offline"),
    location: text(300),
    meeting_url: z.union([z.string().trim().regex(/^https?:\/\/\S+$/, "Đường dẫn phòng họp phải bắt đầu bằng http(s)://"), z.literal("")]).default(""),
    capacity: z.coerce.number().int().min(0, "Sức chứa không hợp lệ").max(100000).default(0),
    audience: z.enum(EVENT_AUDIENCES).default("members"),
    needs_approval: z.boolean().default(false),
    registration_open: z.boolean().default(true),
    content_vi: z.string().trim().min(1, "Cần nhập nội dung").max(20000),
    content_en: text(20000),
  })
  .refine((v) => v.ends_at > v.starts_at, { message: "Thời gian kết thúc phải sau thời gian bắt đầu", path: ["ends_at"] })
  .refine((v) => !v.register_deadline || v.register_deadline <= v.starts_at, { message: "Hạn đăng ký phải trước khi sự kiện bắt đầu", path: ["register_deadline"] })
  .refine((v) => v.format === "online" || v.location, { message: "Cần nhập địa điểm", path: ["location"] });
export type EventInput = z.infer<typeof eventSchema>;

/** Khách (không có tài khoản) đăng ký sự kiện mở cho công chúng */
export const guestSchema = z.object({
  full_name: z.string().trim().min(2, "fullName").max(120, "fullName"),
  email: z.string().trim().toLowerCase().regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "email").max(200, "email"),
  phone: z.union([z.string().trim().regex(/^[+\d][\d\s.-]{7,17}$/, "phone"), z.literal("")]).default(""),
});
export const surveySchema = z.object({ rating: z.coerce.number().int().min(1).max(5), comment: text(2000) });
