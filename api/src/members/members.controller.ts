import { BadRequestException, Body, Controller, ForbiddenException, Get, HttpCode, NotFoundException, Param, Patch, Post, Query, Res, UseGuards } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import ExcelJS from "exceljs";
import type { Response } from "express";
import { Types, type Model } from "mongoose";
import { LEVEL_LABELS, LEVELS, MEMBERSHIP_ACTIONS, MEMBERSHIP_LABELS, MEMBERSHIP_STATUSES, profileSchema, type MembershipAction } from "@clb/shared/domain/member";
import { M, type ApprovalRecord, type Club, type ClubMembership, type Guardian, type MemberProfile, type User } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { nameKey } from "../auth/register.controller";
import { RolesService } from "../access/roles.service";
import { AuditService } from "../audit/audit.service";
import { FilesService } from "../files/files.service";
import { escapeRegex, oid, out, parse } from "../common/util";
import { MembershipService } from "./membership.service";

type UserDoc = User & { _id: Types.ObjectId };
type Filters = { q?: string; club?: string; level?: string; status?: string; page?: string; limit?: string };
const STAFF_ACTIONS: MembershipAction[] = ["approve", "request_info", "reject", "suspend", "restore", "end"];

/**
 * Quản lý thành viên (SRS 3.2C, UI17). Phạm vi dữ liệu quyết định ở đây:
 * - Super Admin, Ban điều hành: mọi thành viên, mọi CLB.
 * - Chủ nhiệm / phó chủ nhiệm: chỉ thành viên có yêu cầu / đang ở CLB mình phụ trách, và chỉ thấy phần thuộc CLB đó (TC05).
 * - Người khác: 403.
 */
@Controller("api/members")
@UseGuards(AuthGuard)
export class MembersController {
  constructor(
    private readonly roles: RolesService,
    private readonly membershipService: MembershipService,
    private readonly audit: AuditService,
    private readonly files: FilesService,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
    @InjectModel(M.Guardian) private readonly guardians: Model<Guardian>,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
    @InjectModel(M.ApprovalRecord) private readonly records: Model<ApprovalRecord>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.User) private readonly users: Model<User>,
  ) {}

  /** Phạm vi CLB của người gọi; không quản lý CLB nào → 403 */
  private async scope(user: AuthUser) {
    const managed = await this.roles.managedClubs(user.id);
    if (managed !== "all" && managed.length === 0) throw new ForbiddenException("Bạn không có quyền làm việc này");
    return managed;
  }

  /** Tìm thành viên theo bộ lọc trong phạm vi được phép — dùng chung cho danh sách và xuất Excel (TC15) */
  private async find(user: AuthUser, f: Filters, paged: boolean) {
    const managed = await this.scope(user);
    const mFilter: Record<string, unknown> = {};
    if (managed !== "all") mFilter.club_id = { $in: managed };
    if (f.club) {
      const club = oid(f.club);
      if (managed !== "all" && !managed.some((id) => id.equals(club))) throw new NotFoundException("Không tìm thấy");
      mFilter.club_id = club;
    }
    if (f.status) {
      if (!(MEMBERSHIP_STATUSES as readonly string[]).includes(f.status)) throw new BadRequestException("Trạng thái không hợp lệ");
      mFilter.status = f.status;
    }
    const pFilter: Record<string, unknown> = { member_code: { $type: "string" } };
    // lọc theo CLB / trạng thái, hoặc người gọi chỉ quản lý một số CLB → chỉ lấy người có dòng tham gia phù hợp
    if (Object.keys(mFilter).length) pFilter.user_id = { $in: await this.memberships.distinct("user_id", mFilter) };
    if (f.level) {
      if (!(LEVELS as readonly string[]).includes(f.level)) throw new BadRequestException("Cấp học không hợp lệ");
      pFilter.level = f.level;
    }
    const q = String(f.q ?? "").trim().slice(0, 100);
    if (q) {
      const rx = new RegExp(escapeRegex(q), "i");
      const byEmail = await this.users.find({ email: rx }, { _id: 1 }).limit(500).lean();
      pFilter.$or = [{ name_key: new RegExp(escapeRegex(nameKey(q))) }, { school: rx }, { member_code: rx }, { user_id: { $in: byEmail.map((u) => u._id) } }];
    }

    const limit = paged ? Math.min(Math.max(Number(f.limit) || 50, 1), 100) : 20000;
    const page = paged ? Math.max(Number(f.page) || 1, 1) : 1;
    const [total, rows] = await Promise.all([
      this.profiles.countDocuments(pFilter),
      this.profiles.find(pFilter).sort({ created_at: -1 }).skip((page - 1) * limit).limit(limit).lean<MemberProfile[]>(),
    ]);
    const ids = rows.map((r) => r.user_id);
    const [users, ms, clubs] = await Promise.all([
      this.users.find({ _id: { $in: ids } }, { email: 1, account_status: 1 }).lean<UserDoc[]>(),
      this.memberships.find({ user_id: { $in: ids }, ...(managed !== "all" && { club_id: { $in: managed } }) }).lean<ClubMembership[]>(),
      this.clubs.find(managed === "all" ? {} : { _id: { $in: managed } }, { name: 1, club_code: 1 }).sort({ sort: 1 }).lean<Club[]>(),
    ]);
    const userOf = new Map(users.map((u) => [String(u._id), u]));
    const clubOf = new Map(clubs.map((c) => [String(c._id), c]));
    const items = rows.map((p) => ({
      user_id: String(p.user_id),
      member_code: p.member_code,
      full_name: p.full_name,
      email: userOf.get(String(p.user_id))?.email ?? "",
      account_status: userOf.get(String(p.user_id))?.account_status ?? "active",
      phone: p.phone,
      dob: p.dob,
      school: p.school,
      level: p.level,
      province: p.province,
      created_at: p.created_at,
      memberships: ms
        .filter((m) => m.user_id.equals(p.user_id as Types.ObjectId))
        .map((m) => ({ id: String(m._id), club_id: String(m.club_id), club: clubOf.get(String(m.club_id))?.name?.vi ?? "", club_code: clubOf.get(String(m.club_id))?.club_code ?? "", status: m.status })),
    }));
    return { items, total, page, limit, clubs: clubs.map((c) => ({ id: String(c._id), name: c.name?.vi ?? "", club_code: c.club_code })), all: managed === "all" };
  }

  @Get()
  list(@Query() q: Filters, @CurrentUser() user: AuthUser) {
    return this.find(user, q, true);
  }

  /** Xuất danh sách Excel theo đúng bộ lọc đang xem */
  @Get("export.xlsx")
  async export(@Query() q: Filters, @CurrentUser() user: AuthUser, @Res() res: Response) {
    const { items } = await this.find(user, q, false);
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Thành viên");
    ws.columns = [
      { header: "Mã thành viên", key: "code", width: 18 }, { header: "Họ và tên", key: "name", width: 28 }, { header: "Email", key: "email", width: 30 },
      { header: "Số điện thoại", key: "phone", width: 16 }, { header: "Ngày sinh", key: "dob", width: 12 }, { header: "Trường", key: "school", width: 32 },
      { header: "Cấp học", key: "level", width: 22 }, { header: "Tỉnh/thành phố", key: "province", width: 18 }, { header: "Câu lạc bộ (trạng thái)", key: "clubs", width: 60 },
      { header: "Tài khoản", key: "account", width: 12 }, { header: "Ngày đăng ký", key: "created", width: 14 },
    ];
    ws.getRow(1).font = { bold: true };
    // ô bắt đầu bằng = + - @ có thể bị Excel hiểu là công thức → thêm dấu nháy để luôn là chữ
    const safe = (v: unknown) => (/^[=+\-@\t\r]/.test(String(v ?? "")) ? `'${v}` : String(v ?? ""));
    for (const m of items) {
      ws.addRow({
        code: m.member_code, name: safe(m.full_name), email: safe(m.email), phone: safe(m.phone), dob: m.dob, school: safe(m.school),
        level: LEVEL_LABELS[m.level as keyof typeof LEVEL_LABELS]?.vi ?? m.level, province: m.province,
        clubs: m.memberships.map((x) => `${x.club} (${MEMBERSHIP_LABELS[x.status as keyof typeof MEMBERSHIP_LABELS]?.vi ?? x.status})`).join("; "),
        account: m.account_status === "locked" ? "Đã khoá" : "Hoạt động",
        created: new Date(m.created_at).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }),
      });
    }
    await this.audit.write({ actor: user, action: "members.export", detail: `${items.length} dòng — bộ lọc ${JSON.stringify({ q: q.q, club: q.club, level: q.level, status: q.status })}` });
    res.setHeader("content-type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("content-disposition", `attachment; filename="thanh-vien-${new Date().toISOString().slice(0, 10)}.xlsx"`);
    res.setHeader("cache-control", "private, no-store");
    res.end(Buffer.from(await wb.xlsx.writeBuffer()));
  }

  /** Hồ sơ 1 thành viên + các CLB + lịch sử tham gia (chỉ phần thuộc phạm vi của người gọi) */
  @Get(":userId")
  async one(@Param("userId") userId: string, @CurrentUser() user: AuthUser) {
    const managed = await this.scope(user);
    const uid = oid(userId);
    const [p, u, ms] = await Promise.all([
      this.profiles.findOne({ user_id: uid, member_code: { $type: "string" } }).lean<MemberProfile>(),
      this.users.findById(uid, { email: 1, account_status: 1, email_verified_at: 1 }).lean<UserDoc>(),
      this.memberships.find({ user_id: uid, ...(managed !== "all" && { club_id: { $in: managed } }) }).sort({ created_at: 1 }).lean<ClubMembership[]>(),
    ]);
    // chủ nhiệm chỉ xem được người có liên quan tới CLB mình
    if (!p || !u || (managed !== "all" && ms.length === 0)) throw new NotFoundException("Không tìm thấy");
    const [guardian, history, clubs] = await Promise.all([
      this.guardians.findOne({ user_id: uid }).lean<Guardian>(),
      this.records.find({ subject_type: "membership", subject_id: { $in: ms.map((m) => m._id) } }).sort({ created_at: -1 }).limit(200).lean<ApprovalRecord[]>(),
      this.clubs.find(managed === "all" ? { status: { $ne: "archived" } } : { _id: { $in: managed } }, { name: 1, club_code: 1 }).sort({ sort: 1 }).lean<Club[]>(),
    ]);
    const actors = await this.users.find({ _id: { $in: history.map((h) => h.actor_id).filter(Boolean) } }, { email: 1 }).lean<UserDoc[]>();
    const emailOf = new Map(actors.map((a) => [String(a._id), a.email]));
    const allClubs = await this.clubs.find({ _id: { $in: ms.map((m) => m.club_id) } }, { name: 1, club_code: 1 }).lean<Club[]>();
    const nameOf = new Map(allClubs.map((c) => [String(c._id), c.name?.vi ?? ""]));
    return {
      user_id: userId,
      email: u.email,
      account_status: u.account_status,
      profile: { ...out(p), avatar_url: p.avatar ? this.files.signDocLink(p.avatar) : "", pending_club_ids: undefined },
      guardian: guardian ? out(guardian) : null,
      memberships: ms.map((m) => ({ ...out(m), club: nameOf.get(String(m.club_id)) ?? "" })),
      history: history.map((h) => ({ id: String(h._id), at: h.created_at, club: nameOf.get(String(h.club_id)) ?? "", action: h.action, previous_status: h.previous_status, new_status: h.new_status, comment: h.comment, actor: emailOf.get(String(h.actor_id)) ?? "" })),
      clubs: clubs.map((c) => ({ id: String(c._id), name: c.name?.vi ?? "", club_code: c.club_code })),
      all: managed === "all",
    };
  }

  /** Sửa thông tin cá nhân của thành viên — chỉ Super Admin / Ban điều hành */
  @Patch(":userId")
  async update(@Param("userId") userId: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.roles.requireGlobal(user.id, ["super_admin", "board"]);
    const d = parse(profileSchema, body);
    const r = await this.profiles.updateOne({ user_id: oid(userId) }, { $set: { ...d, name_key: nameKey(d.full_name) } });
    if (r.matchedCount === 0) throw new NotFoundException("Không tìm thấy");
    await this.audit.write({ actor: user, action: "member.update", targetType: "user", targetId: userId });
    return { ok: true };
  }

  /** Duyệt / yêu cầu bổ sung / từ chối / tạm khoá / mở khoá / chấm dứt 1 yêu cầu tham gia */
  @Post("memberships/:id/decision")
  @HttpCode(200)
  async decide(@Param("id") id: string, @Body() body: { action?: string; comment?: string }, @CurrentUser() user: AuthUser) {
    await this.scope(user);
    const action = String(body?.action) as MembershipAction;
    if (!MEMBERSHIP_ACTIONS.includes(action) || !STAFF_ACTIONS.includes(action)) throw new BadRequestException("Thao tác không hợp lệ");
    return out(await this.membershipService.transition(id, action, user, body?.comment ?? ""));
  }

  /** Đưa thành viên vào thêm 1 CLB (chuyển CLB = thêm CLB mới rồi chấm dứt ở CLB cũ) */
  @Post(":userId/memberships")
  async add(@Param("userId") userId: string, @Body() body: { club_id?: string }, @CurrentUser() user: AuthUser) {
    await this.scope(user);
    const uid = oid(userId);
    if (!(await this.profiles.exists({ user_id: uid, member_code: { $type: "string" } }))) throw new NotFoundException("Không tìm thấy");
    return out(await this.membershipService.addByStaff(uid, oid(body?.club_id), user));
  }

  /** Khoá / mở khoá tài khoản (không đăng nhập được) — chỉ Super Admin / Ban điều hành; không tự khoá mình, không khoá Super Admin */
  @Post(":userId/lock")
  @HttpCode(200)
  async lock(@Param("userId") userId: string, @Body() body: { locked?: boolean; reason?: string }, @CurrentUser() user: AuthUser) {
    await this.roles.requireGlobal(user.id, ["super_admin", "board"]);
    if (userId === user.id) throw new BadRequestException("Không tự khoá tài khoản của chính mình");
    const locked = !!body?.locked;
    const reason = String(body?.reason ?? "").trim().slice(0, 500);
    if (locked && !reason) throw new BadRequestException("Cần ghi lý do khoá tài khoản");
    if (locked && (await this.roles.hasGlobal(userId, ["super_admin"]))) throw new ForbiddenException("Không khoá được tài khoản Super Admin");
    const r = await this.users.updateOne({ _id: oid(userId) }, { account_status: locked ? "locked" : "active" });
    if (r.matchedCount === 0) throw new NotFoundException("Không tìm thấy");
    await this.audit.write({ actor: user, action: locked ? "account.lock" : "account.unlock", targetType: "user", targetId: userId, detail: reason });
    return { ok: true };
  }
}
