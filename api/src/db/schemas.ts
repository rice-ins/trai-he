import crypto from "node:crypto";
import { Schema, Types, type InferSchemaType } from "mongoose";
import { ROLES, SCOPES } from "@clb/shared/domain/roles";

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
    sort: { type: Number, default: 0 },
  },
  both,
);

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
];

export type User = InferSchemaType<typeof UserSchema>;
export type Site = InferSchemaType<typeof SiteSchema> & { _id: Types.ObjectId };
export type Club = InferSchemaType<typeof ClubSchema> & { _id: Types.ObjectId };
export type RoleAssignment = InferSchemaType<typeof RoleAssignmentSchema> & { _id: Types.ObjectId };
