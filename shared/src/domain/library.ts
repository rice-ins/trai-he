import { z } from "zod";

/** Thư viện mở (SRS 3.6): sách giấy cho mượn, tài liệu số được phép chia sẻ, đánh giá có duyệt */
type L = { vi: string; en: string };

export const LIBRARY_KINDS = ["book", "document"] as const;
export type LibraryKind = (typeof LIBRARY_KINDS)[number];
export const LIBRARY_KIND_LABELS: Record<LibraryKind, L> = { book: { vi: "Sách", en: "Book" }, document: { vi: "Tài liệu học tập", en: "Study material" } };

/** Quyền chia sẻ tệp (SRS 3.6: không phân phối trái phép tài liệu có bản quyền). "none" → không được kèm tệp tải về */
export const RIGHTS = ["none", "own_work", "permission", "open_license", "public_domain"] as const;
export type Rights = (typeof RIGHTS)[number];
export const RIGHTS_LABELS: Record<Rights, L> = {
  none: { vi: "Có bản quyền, không chia sẻ tệp", en: "Copyrighted, file not shared" },
  own_work: { vi: "Tài liệu do câu lạc bộ tự soạn", en: "Written by the club" },
  permission: { vi: "Tác giả / đơn vị giữ quyền đã cho phép", en: "Shared with the rights holder's permission" },
  open_license: { vi: "Giấy phép mở (Creative Commons…)", en: "Open licence (Creative Commons…)" },
  public_domain: { vi: "Đã hết thời hạn bảo hộ", en: "Public domain" },
};
export const FILE_ACCESS = ["members", "public"] as const;
export const FILE_ACCESS_LABELS: Record<(typeof FILE_ACCESS)[number], L> = { members: { vi: "Chỉ thành viên tải được", en: "Members only" }, public: { vi: "Ai cũng tải được", en: "Anyone" } };

export const LOAN_STATUSES = ["requested", "borrowed", "returned", "rejected", "cancelled"] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];
export const LOAN_LABELS: Record<LoanStatus | "overdue", L> = {
  requested: { vi: "Chờ nhận sách", en: "Requested" },
  borrowed: { vi: "Đang mượn", en: "On loan" },
  returned: { vi: "Đã trả", en: "Returned" },
  rejected: { vi: "Từ chối", en: "Declined" },
  cancelled: { vi: "Đã hủy", en: "Cancelled" },
  overdue: { vi: "Quá hạn trả", en: "Overdue" },
};
export const loanDisplay = (l: { status: string; due_date?: string | null }, today: string) => (l.status === "borrowed" && !!l.due_date && l.due_date < today ? "overdue" : (l.status as LoanStatus));

export const REVIEW_STATUSES = ["pending", "approved", "hidden"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export const REVIEW_LABELS: Record<ReviewStatus, L> = { pending: { vi: "Chờ duyệt", en: "Pending" }, approved: { vi: "Đang hiện", en: "Published" }, hidden: { vi: "Đã ẩn", en: "Hidden" } };

const OID = /^[a-f0-9]{24}$/;
const text = (max: number) => z.string().trim().max(max).default("");
/** "a, b ,c" → ["a","b","c"] */
const list = z.string().max(1000).default("").transform((s) => [...new Set(s.split(",").map((x) => x.trim()).filter(Boolean))].slice(0, 30));

export const libraryItemSchema = z.object({
  kind: z.enum(LIBRARY_KINDS).default("book"),
  title: z.string().trim().min(1, "Cần nhập tên sách / tài liệu").max(300),
  authors: list,
  category_id: z.union([z.string().regex(OID), z.literal("")]).default(""),
  topics: list,
  language: z.enum(["vi", "en", "other"]).default("vi"),
  publisher: text(200),
  year: z.union([z.coerce.number().int().min(1000).max(2100), z.literal("")]).default(""),
  intro_vi: text(20000),
  intro_en: text(20000),
  copies_total: z.coerce.number().int().min(0).max(10000).default(0),
  rights: z.enum(RIGHTS).default("none"),
  rights_note: text(500),
  file_access: z.enum(FILE_ACCESS).default("members"),
  published: z.boolean().default(true),
});
export type LibraryItemInput = z.infer<typeof libraryItemSchema>;
export const reviewSchema = z.object({ rating: z.coerce.number().int().min(1, "rating").max(5, "rating"), body: z.string().trim().min(10, "reviewBody").max(3000, "reviewBody") });
