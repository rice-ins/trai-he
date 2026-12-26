import crypto from "node:crypto";
import { Schema, Types, type InferSchemaType } from "mongoose";
import { ROLES, SCOPES } from "@clb/shared/domain/roles";
import { INTERESTS, LEVELS, MEMBERSHIP_STATUSES } from "@clb/shared/domain/member";
import { EVENT_AUDIENCES, EVENT_FORMATS, EVENT_STATUSES, EVENT_TYPES, REGISTRATION_STATUSES } from "@clb/shared/domain/event";
import { FILE_ACCESS, LIBRARY_KINDS, LOAN_STATUSES, REVIEW_STATUSES, RIGHTS } from "@clb/shared/domain/library";
import { BRAND_STATUSES, PORTFOLIO_CATEGORIES, PORTFOLIO_STATUSES } from "@clb/shared/domain/portfolio";
import { PRIORITIES, PROJECT_KINDS, PROJECT_STATUSES, RIVA_STATUSES, TASK_STATUSES, VISIBILITIES } from "@clb/shared/domain/project";

/**
 * Toàn bộ dữ liệu trong MongoDB.
 * Tên trường giữ nguyên dạng snake_case như trước để giao diện không phải đổi.
 * Ngày không có giờ (dob, deadline…) lưu dạng chuỗi "YYYY-MM-DD".
 */

const { ObjectId, Mixed } = Schema.Types;
const ref = { type: ObjectId, default: null };
const str = { type: String, default: "" };
const created = { timestamps: { createdAt: "created_at", updatedAt: false }, versionKey: false } as const;
const both = { timestamps: { createdAt: "created_at", updatedAt: "updated_at" }, versionKey: false } as const;

// ---------------------------------------------------------------- tài khoản
export const UserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: str, // rỗng = chưa đặt mật khẩu (vừa được mời)
    password_changed_at: { type: Date, default: null }, // đổi mật khẩu → phiên cũ hết hiệu lực
    /** SRS 6.4: lúc xác thực email (null = chưa xác thực) */
    email_verified_at: { type: Date, default: null },
    /** active = dùng bình thường; locked = bị khoá, không đăng nhập được */
    account_status: { type: String, enum: ["active", "locked"], default: "active" },
  },
  created,
);

/**
 * Mã 6 số gửi qua email (xác thực email khi đăng ký). Chỉ lưu mã băm, sai quá 5 lần thì huỷ, tự xoá khi hết hạn 10 phút.
 * Mỗi email chỉ có 1 mã còn hiệu lực trong 1 site (xin mã mới → mã cũ mất).
 */
export const LoginCodeSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    site_id: { type: ObjectId, required: true },
    code_hash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expires_at: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { versionKey: false },
);
LoginCodeSchema.index({ site_id: 1, email: 1 }, { unique: true });

/** Link đặt mật khẩu (mời / quên mật khẩu): chỉ lưu mã băm, dùng 1 lần, tự xoá khi hết hạn */
export const PasswordTokenSchema = new Schema(
  {
    token_hash: { type: String, required: true, unique: true },
    user_id: { type: ObjectId, required: true },
    purpose: { type: String, enum: ["invite", "reset"], required: true },
    expires_at: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { versionKey: false },
);

// ---------------------------------------------------------------- site & nội dung web
export const SiteSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, match: /^[a-z0-9-]+$/ },
    name: { type: String, required: true },
    blueprint: { type: String, required: true },
    site_url: str,
    revalidate_url: str,
    revalidate_secret: { type: String, default: () => crypto.randomBytes(32).toString("hex") },
  },
  created,
);

export const SiteMemberSchema = new Schema(
  {
    site_id: { type: ObjectId, required: true },
    user_id: { type: ObjectId, required: true },
    role: { type: String, enum: ["owner", "editor"], default: "editor" },
  },
  created,
);
SiteMemberSchema.index({ site_id: 1, user_id: 1 }, { unique: true });
SiteMemberSchema.index({ user_id: 1 });

/** Mỗi bản ghi = 1 mục của collection (slug = mã) hoặc 1 singleton (slug = "_") */
export const EntrySchema = new Schema(
  {
    site_id: { type: ObjectId, required: true },
    collection: { type: String, required: true },
    slug: { type: String, required: true, match: /^([a-z0-9-]+|_)$/ },
    data: { type: Mixed, default: {} },
    sort: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
    updated_at: { type: Date, default: () => new Date() },
    updated_by: ref,
  },
  // "collection" là tên dùng chung của mọi dữ liệu cũ → giữ nguyên, chỉ dùng như trường dữ liệu bình thường
  { versionKey: false, minimize: false, suppressReservedKeysWarning: true },
);
EntrySchema.index({ site_id: 1, collection: 1, slug: 1 }, { unique: true });
EntrySchema.index({ site_id: 1, collection: 1, sort: 1 });

export const SubmissionSchema = new Schema(
  {
    site_id: { type: ObjectId, required: true },
    form_type: { type: String, required: true },
    data: { type: Mixed, required: true },
    /** moi → da-lien-he → xong */
    status: { type: String, enum: ["moi", "da-lien-he", "xong"], default: "moi" },
  },
  { ...created, minimize: false },
);
SubmissionSchema.index({ site_id: 1, created_at: -1 });
SubmissionSchema.index({ site_id: 1, "data.request_id": 1 }, { sparse: true });

/** Đếm số lần gửi (form, đăng nhập) theo khoá — chống spam */
export const RateLimitSchema = new Schema(
  {
    _id: { type: String, required: true },
    window_start: { type: Date, required: true, index: { expireAfterSeconds: 3600 } },
    count: { type: Number, required: true },
  },
  { versionKey: false },
);

/** Bộ đếm tăng dần (mã thành viên LUYT-2026-0001, mã dự án, mã sự kiện) */
export const CounterSchema = new Schema({ _id: { type: String, required: true }, seq: { type: Number, default: 0 } }, { versionKey: false });

// ---------------------------------------------------------------- phân quyền (SRS 2.2)
/**
 * Mỗi dòng = 1 vai trò của 1 tài khoản trong 1 phạm vi. Một tài khoản có nhiều dòng:
 * nhiều CLB, mỗi CLB một vai trò khác nhau. Vai trò toàn hệ thống: scope "global", scope_id null.
 */
export const RoleAssignmentSchema = new Schema(
  {
    user_id: { type: ObjectId, required: true },
    role: { type: String, enum: ROLES, required: true },
    scope: { type: String, enum: SCOPES, required: true },
    scope_id: ref,
    granted_by: ref,
  },
  created,
);
RoleAssignmentSchema.index({ user_id: 1, role: 1, scope_id: 1 }, { unique: true });
RoleAssignmentSchema.index({ scope: 1, scope_id: 1, role: 1 });

// ---------------------------------------------------------------- câu lạc bộ (SRS 3.3)
const i18n = { vi: str, en: str };
export const CLUB_STATUSES = ["active", "paused", "archived"] as const;

export const ClubSchema = new Schema(
  {
    club_code: { type: String, required: true, unique: true }, // CLUB01…
    slug: { type: String, required: true, unique: true, match: /^[a-z0-9-]+$/ },
    name: i18n,
    logo: str,
    cover: str, // ảnh bìa
    summary: i18n, // mô tả ngắn
    description: i18n, // giới thiệu chi tiết
    goals: i18n, // mục tiêu hoạt động
    audience: i18n, // đối tượng tham gia
    location: i18n, // địa điểm sinh hoạt
    schedule: i18n, // lịch sinh hoạt
    requirements: i18n, // điều kiện tham gia
    benefits: i18n, // quyền lợi thành viên
    /** active = đang hoạt động; paused = tạm dừng (ẩn nút đăng ký); archived = ngừng, không hiện công khai */
    status: { type: String, enum: CLUB_STATUSES, default: "active" },
    recruiting: { type: Boolean, default: true }, // đang mở đợt tuyển thành viên
    /** nhóm trong hồ sơ năng lực khi dự án của CLB được nghiệm thu */
    portfolio_category: { type: String, enum: PORTFOLIO_CATEGORIES, default: "events" },
    manages_library: { type: Boolean, default: false }, // ban chủ nhiệm CLB này quản lý Thư viện mở
    sort: { type: Number, default: 0 },
  },
  both,
);

// ---------------------------------------------------------------- thành viên (SRS 3.2)
const day = { type: String, default: "" }; // "YYYY-MM-DD"

/** Hồ sơ cá nhân: 1 tài khoản = 1 hồ sơ. Mã thành viên cấp khi xác thực email xong */
export const MemberProfileSchema = new Schema(
  {
    user_id: { type: ObjectId, required: true, unique: true },
    member_code: { type: String, default: null }, // LUYT-2026-0001
    full_name: { type: String, required: true },
    /** tên viết thường không dấu để tìm kiếm */
    name_key: str,
    dob: day,
    phone: str,
    school: str,
    level: { type: String, enum: LEVELS, required: true },
    province: str,
    interests: { type: [String], enum: INTERESTS, default: [] },
    bio: str,
    avatar: str, // /files/media/<id>/<tên>
    /** các CLB chọn lúc đăng ký — thành yêu cầu tham gia sau khi xác thực email */
    pending_club_ids: { type: [ObjectId], default: [] },
    locale: { type: String, enum: ["vi", "en"], default: "vi" },
    consent_at: { type: Date, default: null }, // đồng ý chính sách quyền riêng tư
    /** Chia sẻ hồ sơ năng lực: mặc định TẮT; bật thì ai có link (mã ngẫu nhiên) xem được các mục đã chọn công khai */
    share: { type: { _id: false, enabled: { type: Boolean, default: false }, token: str, show_school: { type: Boolean, default: false }, show_bio: { type: Boolean, default: false }, show_clubs: { type: Boolean, default: true } }, default: () => ({}) },
  },
  both,
);
MemberProfileSchema.index({ member_code: 1 }, { unique: true, partialFilterExpression: { member_code: { $type: "string" } } });
MemberProfileSchema.index({ name_key: 1 });
MemberProfileSchema.index({ "share.token": 1 }, { unique: true, partialFilterExpression: { "share.token": { $gt: "" } } });

/** Phụ huynh / người giám hộ của thành viên dưới 18 tuổi */
export const GuardianSchema = new Schema(
  {
    user_id: { type: ObjectId, required: true, unique: true },
    full_name: { type: String, required: true },
    relationship: str,
    phone: str,
    email: str,
    consent_at: { type: Date, default: null },
  },
  both,
);

/** Quan hệ thành viên – CLB: mỗi CLB 1 dòng độc lập (TC03) */
export const ClubMembershipSchema = new Schema(
  {
    user_id: { type: ObjectId, required: true },
    club_id: { type: ObjectId, required: true },
    status: { type: String, enum: MEMBERSHIP_STATUSES, default: "pending" },
    /** lời nhắn gần nhất của người duyệt (yêu cầu bổ sung, lý do từ chối / khoá) — thành viên đọc được */
    last_comment: str,
    /** lời nhắn của thành viên khi gửi lại */
    member_note: str,
    requested_at: { type: Date, default: () => new Date() },
    decided_at: { type: Date, default: null },
    decided_by: ref,
  },
  both,
);
ClubMembershipSchema.index({ user_id: 1, club_id: 1 }, { unique: true });
ClubMembershipSchema.index({ club_id: 1, status: 1 });

/** Lịch sử mọi lần duyệt / đổi trạng thái (SRS 2.2, 6.3): ai, lúc nào, từ đâu sang đâu, lời nhắn. Chỉ ghi thêm, không sửa */
export const ApprovalRecordSchema = new Schema(
  {
    subject_type: { type: String, required: true }, // "membership", sau này: "project", "portfolio_item"…
    subject_id: { type: ObjectId, required: true },
    /** thành viên liên quan (để xem lịch sử theo người) */
    user_id: ref,
    club_id: ref,
    actor_id: ref,
    action: { type: String, required: true },
    previous_status: str,
    new_status: str,
    comment: str,
  },
  created,
);
ApprovalRecordSchema.index({ subject_type: 1, subject_id: 1, created_at: 1 });
ApprovalRecordSchema.index({ user_id: 1, created_at: -1 });

/** Thông báo trong hệ thống (SRS 3.9). Chữ lưu sẵn 2 ngôn ngữ */
export const NotificationSchema = new Schema(
  {
    user_id: { type: ObjectId, required: true },
    type: { type: String, required: true },
    title: i18n,
    body: i18n,
    /** đường dẫn trong web (không kèm ngôn ngữ), vd /tai-khoan/cau-lac-bo */
    link: str,
    read_at: { type: Date, default: null },
  },
  created,
);
NotificationSchema.index({ user_id: 1, created_at: -1 });

/** Nhật ký hệ thống (NFR08): đăng nhập, thao tác và phê duyệt quan trọng */
export const AuditLogSchema = new Schema(
  {
    actor_id: ref,
    actor_email: str,
    action: { type: String, required: true }, // vd "auth.login", "membership.approve", "role.grant"
    target_type: str,
    target_id: ref,
    detail: str,
    ip: str,
  },
  created,
);
AuditLogSchema.index({ created_at: -1 });

// ---------------------------------------------------------------- dự án, kế hoạch, nhiệm vụ (SRS 3.4)
/** Tệp đính kèm riêng tư: chỉ mở bằng link có hạn do API cấp sau khi kiểm tra quyền */
const attachments = { type: [{ _id: false, file_id: { type: String, required: true }, name: str }], default: [] };

export const ProjectSchema = new Schema(
  {
    project_code: { type: String, required: true, unique: true }, // DA-2026-0001 / KH-2026-0001
    kind: { type: String, enum: PROJECT_KINDS, default: "project" },
    name: i18n,
    club_id: { type: ObjectId, required: true }, // CLB chủ trì
    partner_club_ids: { type: [ObjectId], default: [] }, // CLB phối hợp
    lead_id: { type: ObjectId, required: true }, // trưởng dự án
    advisor_id: ref,
    goals: str,
    content: str,
    beneficiaries: str,
    start_date: day,
    end_date: day,
    budget: str, // chỉ lưu thông tin
    outputs: str, // chỉ tiêu đầu ra
    cover: str, // ảnh bìa trên trang công khai
    attachments,
    visibility: { type: String, enum: VISIBILITIES, default: "internal" },
    /** "Có cần RIVA xem xét hay không" (SRS 3.8) */
    needs_riva_review: { type: Boolean, default: false },
    status: { type: String, enum: PROJECT_STATUSES, default: "draft" },
    riva_status: { type: String, enum: RIVA_STATUSES, default: "none" },
    /** lời nhắn gần nhất của người xem xét (yêu cầu chỉnh sửa, lý do…) */
    last_comment: str,
    /** nhận xét, đánh giá chất lượng của RIVA (RIVA06) */
    riva_comment: str,
    /** báo cáo kết quả khi nộp nghiệm thu */
    result: str,
    completed_at: { type: Date, default: null },
    created_by: ref,
  },
  both,
);
ProjectSchema.index({ club_id: 1, status: 1 });
ProjectSchema.index({ status: 1, riva_status: 1 });

/** Thành viên dự án. Trưởng dự án cũng có 1 dòng (role "lead") */
export const ProjectMemberSchema = new Schema(
  { project_id: { type: ObjectId, required: true }, user_id: { type: ObjectId, required: true }, role: { type: String, enum: ["lead", "member"], default: "member" } },
  created,
);
ProjectMemberSchema.index({ project_id: 1, user_id: 1 }, { unique: true });
ProjectMemberSchema.index({ user_id: 1 });

export const TaskSchema = new Schema(
  {
    project_id: { type: ObjectId, required: true },
    club_id: { type: ObjectId, required: true },
    title: { type: String, required: true },
    assignee_id: { type: ObjectId, required: true },
    assigner_id: { type: ObjectId, required: true },
    start_date: day,
    due_date: day,
    priority: { type: String, enum: PRIORITIES, default: "normal" },
    description: str,
    attachments,
    /** kết quả đầu ra thành viên nộp */
    result: str,
    result_files: attachments,
    progress: { type: Number, default: 0, min: 0, max: 100 },
    status: { type: String, enum: TASK_STATUSES, default: "todo" },
    last_comment: str,
    /** ngày (YYYY-MM-DD) đã gửi nhắc hạn gần nhất — mỗi ngày nhắc tối đa 1 lần */
    reminded_on: str,
    done_at: { type: Date, default: null },
  },
  both,
);
TaskSchema.index({ project_id: 1, status: 1 });
TaskSchema.index({ assignee_id: 1, status: 1 });
TaskSchema.index({ status: 1, due_date: 1 });

/** Cập nhật tiến độ và mọi lần đổi trạng thái của nhiệm vụ. Chỉ ghi thêm */
export const TaskUpdateSchema = new Schema(
  { task_id: { type: ObjectId, required: true }, user_id: { type: ObjectId, required: true }, action: str, note: str, progress: { type: Number, default: null }, previous_status: str, new_status: str },
  created,
);
TaskUpdateSchema.index({ task_id: 1, created_at: 1 });

// ---------------------------------------------------------------- sự kiện (SRS 3.5)
export const EventSchema = new Schema(
  {
    event_code: { type: String, required: true, unique: true }, // SK-2026-0001
    name: i18n,
    type: { type: String, enum: EVENT_TYPES, default: "other" },
    club_id: { type: ObjectId, required: true },
    owner_id: { type: ObjectId, required: true }, // người phụ trách
    project_id: ref,
    starts_at: { type: Date, required: true },
    ends_at: { type: Date, required: true },
    register_deadline: { type: Date, default: null }, // null = tới lúc bắt đầu
    format: { type: String, enum: EVENT_FORMATS, default: "offline" },
    location: str,
    meeting_url: str, // chỉ người đã được xác nhận mới thấy
    capacity: { type: Number, default: 0, min: 0 }, // 0 = không giới hạn
    /** số chỗ đang giữ (chờ duyệt + đã xác nhận). Chỉ tăng / giảm bằng lệnh nguyên tử ở EventsService → không vượt sức chứa (TC11) */
    taken: { type: Number, default: 0 },
    audience: { type: String, enum: EVENT_AUDIENCES, default: "members" },
    needs_approval: { type: Boolean, default: false },
    registration_open: { type: Boolean, default: true },
    content: i18n,
    banner: str,
    status: { type: String, enum: EVENT_STATUSES, default: "draft" },
    last_comment: str,
    /** tổng kết của ban tổ chức khi kết thúc */
    summary: str,
    reminded: { type: Boolean, default: false }, // đã nhắc trước ngày diễn ra
    created_by: ref,
  },
  both,
);
EventSchema.index({ status: 1, starts_at: 1 });
EventSchema.index({ club_id: 1, starts_at: -1 });

/** 1 dòng = 1 người đăng ký 1 sự kiện (thành viên có user_id; khách có guest). Kèm luôn điểm danh và khảo sát */
export const EventRegistrationSchema = new Schema(
  {
    event_id: { type: ObjectId, required: true },
    /** "u:<user id>" hoặc "g:<email>" → mỗi người chỉ có 1 dòng trong 1 sự kiện */
    who: { type: String, required: true },
    user_id: ref,
    guest: { type: { _id: false, full_name: str, email: str, phone: str }, default: null },
    status: { type: String, enum: REGISTRATION_STATUSES, default: "confirmed" },
    comment: str,
    attended_at: { type: Date, default: null },
    checkin_method: { type: String, enum: ["", "qr", "manual"], default: "" },
    checked_by: ref,
    survey: { type: { _id: false, rating: Number, comment: str, at: Date }, default: null },
  },
  both,
);
EventRegistrationSchema.index({ event_id: 1, who: 1 }, { unique: true });
EventRegistrationSchema.index({ user_id: 1, created_at: -1 });

// ---------------------------------------------------------------- thư viện mở (SRS 3.6)
export const LibraryCategorySchema = new Schema({ name: i18n, sort: { type: Number, default: 0 } }, created);

export const LibraryItemSchema = new Schema(
  {
    kind: { type: String, enum: LIBRARY_KINDS, default: "book" },
    title: { type: String, required: true },
    authors: { type: [String], default: [] },
    /** tên + tác giả + chủ đề viết thường không dấu để tìm kiếm */
    search_key: str,
    category_id: ref,
    topics: { type: [String], default: [] },
    language: { type: String, default: "vi" },
    publisher: str,
    year: { type: Number, default: null },
    intro: i18n, // bài giới thiệu sách
    cover: str,
    copies_total: { type: Number, default: 0 },
    /** số bản đang được giữ (chờ nhận + đang mượn) — tăng / giảm bằng lệnh nguyên tử */
    copies_out: { type: Number, default: 0 },
    rights: { type: String, enum: RIGHTS, default: "none" },
    rights_note: str,
    file_access: { type: String, enum: FILE_ACCESS, default: "members" },
    file: { type: { _id: false, file_id: str, name: str }, default: null },
    published: { type: Boolean, default: true },
    archived_at: { type: Date, default: null },
    created_by: ref,
  },
  both,
);
LibraryItemSchema.index({ published: 1, archived_at: 1, created_at: -1 });

export const BookReviewSchema = new Schema(
  { item_id: { type: ObjectId, required: true }, user_id: { type: ObjectId, required: true }, rating: { type: Number, required: true, min: 1, max: 5 }, body: str, status: { type: String, enum: REVIEW_STATUSES, default: "pending" }, decided_by: ref },
  both,
);
BookReviewSchema.index({ item_id: 1, user_id: 1 }, { unique: true });
BookReviewSchema.index({ status: 1, created_at: -1 });

export const BookLoanSchema = new Schema(
  { item_id: { type: ObjectId, required: true }, user_id: { type: ObjectId, required: true }, status: { type: String, enum: LOAN_STATUSES, default: "requested" }, due_date: day, borrowed_at: { type: Date, default: null }, returned_at: { type: Date, default: null }, comment: str, decided_by: ref, reminded_on: str },
  both,
);
BookLoanSchema.index({ status: 1, due_date: 1 });
BookLoanSchema.index({ user_id: 1, created_at: -1 });
/** mỗi người chỉ có 1 lượt mượn đang mở cho 1 cuốn */
BookLoanSchema.index({ item_id: 1, user_id: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["requested", "borrowed"] } } });

// ---------------------------------------------------------------- hồ sơ năng lực (SRS 3.7)
export const PortfolioItemSchema = new Schema(
  {
    user_id: { type: ObjectId, required: true },
    category: { type: String, enum: PORTFOLIO_CATEGORIES, required: true },
    title: { type: String, required: true },
    role: str,
    description: str,
    start_date: day,
    end_date: day,
    club_id: ref, // CLB xác nhận nội dung này
    project_id: ref,
    event_id: ref,
    status: { type: String, enum: PORTFOLIO_STATUSES, default: "draft" },
    /** mặc định riêng tư (SRS 3.7) */
    visibility: { type: String, enum: ["private", "public"], default: "private" },
    /** minh chứng — luôn riêng tư, chỉ chủ hồ sơ và người kiểm tra mở được bằng link có hạn (TC14) */
    evidence: { type: [{ kind: { type: String, enum: ["file", "link"], required: true }, name: str, file_id: str, url: str }], default: [] },
    last_comment: str,
    verified_by: ref,
    verified_at: { type: Date, default: null },
    /** "" = thành viên tự thêm; project / event = hệ thống tạo khi dự án nghiệm thu / sự kiện kết thúc */
    source: { type: String, enum: ["", "project", "event"], default: "" },
    submitted_at: { type: Date, default: null },
  },
  both,
);
PortfolioItemSchema.index({ user_id: 1, created_at: -1 });
PortfolioItemSchema.index({ club_id: 1, status: 1 });
PortfolioItemSchema.index({ user_id: 1, project_id: 1 }, { unique: true, partialFilterExpression: { source: "project" } });
PortfolioItemSchema.index({ user_id: 1, event_id: 1 }, { unique: true, partialFilterExpression: { source: "event" } });

// ---------------------------------------------------------------- bảo trợ RIVA (SRS 3.8)
/** Hồ sơ chuyên gia, cố vấn (RIVA02) */
export const AdvisorSchema = new Schema(
  { name: { type: String, required: true }, position: i18n, field: i18n, bio: i18n, photo: str, club_ids: { type: [ObjectId], default: [] }, published: { type: Boolean, default: false }, sort: { type: Number, default: 0 } },
  both,
);
/** Xin dùng tên / logo RIVA (RIVA08): CLB gửi, Đại diện RIVA quyết định */
export const BrandRequestSchema = new Schema(
  { club_id: { type: ObjectId, required: true }, title: { type: String, required: true }, purpose: str, attachment: { type: { _id: false, file_id: str, name: str }, default: null }, status: { type: String, enum: BRAND_STATUSES, default: "pending" }, comment: str, created_by: ref, decided_by: ref, decided_at: { type: Date, default: null } },
  both,
);
BrandRequestSchema.index({ status: 1, created_at: -1 });

// ---------------------------------------------------------------- đăng ký model
export const M = {
  User: "User",
  PasswordToken: "PasswordToken",
  LoginCode: "LoginCode",
  Site: "Site",
  SiteMember: "SiteMember",
  Entry: "Entry",
  Submission: "Submission",
  RateLimit: "RateLimit",
  Counter: "Counter",
  RoleAssignment: "RoleAssignment",
  Club: "Club",
  MemberProfile: "MemberProfile",
  Guardian: "Guardian",
  ClubMembership: "ClubMembership",
  ApprovalRecord: "ApprovalRecord",
  Notification: "Notification",
  AuditLog: "AuditLog",
  Project: "Project",
  ProjectMember: "ProjectMember",
  Task: "Task",
  TaskUpdate: "TaskUpdate",
  Event: "Event",
  EventRegistration: "EventRegistration",
  LibraryCategory: "LibraryCategory",
  LibraryItem: "LibraryItem",
  BookReview: "BookReview",
  BookLoan: "BookLoan",
  PortfolioItem: "PortfolioItem",
  Advisor: "Advisor",
  BrandRequest: "BrandRequest",
} as const;

export const models = [
  { name: M.User, schema: UserSchema, collection: "users" },
  { name: M.PasswordToken, schema: PasswordTokenSchema, collection: "password_tokens" },
  { name: M.LoginCode, schema: LoginCodeSchema, collection: "login_codes" },
  { name: M.Site, schema: SiteSchema, collection: "sites" },
  { name: M.SiteMember, schema: SiteMemberSchema, collection: "site_members" },
  { name: M.Entry, schema: EntrySchema, collection: "entries" },
  { name: M.Submission, schema: SubmissionSchema, collection: "submissions" },
  { name: M.RateLimit, schema: RateLimitSchema, collection: "rate_limits" },
  { name: M.Counter, schema: CounterSchema, collection: "counters" },
  { name: M.RoleAssignment, schema: RoleAssignmentSchema, collection: "role_assignments" },
  { name: M.Club, schema: ClubSchema, collection: "clubs" },
  { name: M.MemberProfile, schema: MemberProfileSchema, collection: "member_profiles" },
  { name: M.Guardian, schema: GuardianSchema, collection: "guardians" },
  { name: M.ClubMembership, schema: ClubMembershipSchema, collection: "club_memberships" },
  { name: M.ApprovalRecord, schema: ApprovalRecordSchema, collection: "approval_records" },
  { name: M.Notification, schema: NotificationSchema, collection: "notifications" },
  { name: M.AuditLog, schema: AuditLogSchema, collection: "audit_logs" },
  { name: M.Project, schema: ProjectSchema, collection: "projects" },
  { name: M.ProjectMember, schema: ProjectMemberSchema, collection: "project_members" },
  { name: M.Task, schema: TaskSchema, collection: "tasks" },
  { name: M.TaskUpdate, schema: TaskUpdateSchema, collection: "task_updates" },
  { name: M.Event, schema: EventSchema, collection: "events" },
  { name: M.EventRegistration, schema: EventRegistrationSchema, collection: "event_registrations" },
  { name: M.LibraryCategory, schema: LibraryCategorySchema, collection: "library_categories" },
  { name: M.LibraryItem, schema: LibraryItemSchema, collection: "library_items" },
  { name: M.BookReview, schema: BookReviewSchema, collection: "book_reviews" },
  { name: M.BookLoan, schema: BookLoanSchema, collection: "book_loans" },
  { name: M.PortfolioItem, schema: PortfolioItemSchema, collection: "portfolio_items" },
  { name: M.Advisor, schema: AdvisorSchema, collection: "advisors" },
  { name: M.BrandRequest, schema: BrandRequestSchema, collection: "brand_requests" },
];

export type User = InferSchemaType<typeof UserSchema>;
export type Site = InferSchemaType<typeof SiteSchema> & { _id: Types.ObjectId };
export type Club = InferSchemaType<typeof ClubSchema> & { _id: Types.ObjectId };
export type RoleAssignment = InferSchemaType<typeof RoleAssignmentSchema> & { _id: Types.ObjectId };
export type MemberProfile = InferSchemaType<typeof MemberProfileSchema> & { _id: Types.ObjectId; created_at: Date };
export type Guardian = InferSchemaType<typeof GuardianSchema> & { _id: Types.ObjectId };
export type ClubMembership = InferSchemaType<typeof ClubMembershipSchema> & { _id: Types.ObjectId; created_at: Date };
export type ApprovalRecord = InferSchemaType<typeof ApprovalRecordSchema> & { _id: Types.ObjectId; created_at: Date };
export type Notification = InferSchemaType<typeof NotificationSchema> & { _id: Types.ObjectId; created_at: Date };
export type AuditLog = InferSchemaType<typeof AuditLogSchema> & { _id: Types.ObjectId; created_at: Date };
export type Project = InferSchemaType<typeof ProjectSchema> & { _id: Types.ObjectId; created_at: Date; updated_at: Date };
export type ProjectMember = InferSchemaType<typeof ProjectMemberSchema> & { _id: Types.ObjectId };
export type Task = InferSchemaType<typeof TaskSchema> & { _id: Types.ObjectId; created_at: Date; updated_at: Date };
export type TaskUpdate = InferSchemaType<typeof TaskUpdateSchema> & { _id: Types.ObjectId; created_at: Date };
type Doc = { _id: Types.ObjectId; created_at: Date; updated_at: Date };
export type ClubEvent = InferSchemaType<typeof EventSchema> & Doc;
export type EventRegistration = InferSchemaType<typeof EventRegistrationSchema> & Doc;
export type LibraryCategory = InferSchemaType<typeof LibraryCategorySchema> & Doc;
export type LibraryItem = InferSchemaType<typeof LibraryItemSchema> & Doc;
export type BookReview = InferSchemaType<typeof BookReviewSchema> & Doc;
export type BookLoan = InferSchemaType<typeof BookLoanSchema> & Doc;
export type PortfolioItem = InferSchemaType<typeof PortfolioItemSchema> & Doc;
export type Advisor = InferSchemaType<typeof AdvisorSchema> & Doc;
export type BrandRequest = InferSchemaType<typeof BrandRequestSchema> & Doc;
