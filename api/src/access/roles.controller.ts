import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, Post, UseGuards } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { ROLE_LABELS, ROLES, scopeOf, type Role } from "@clb/shared/domain/roles";
import { M, type Club, type RoleAssignment, type User } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import { AuthService, type AuthUser } from "../auth/auth.service";
import { AuditService } from "../audit/audit.service";
import { EMAIL, inviteNote, isDuplicate, oid } from "../common/util";
import { RolesService } from "./roles.service";

/** Vai trò Ban điều hành được cấp (phân công ban chủ nhiệm, cố vấn của CLB). Vai trò toàn hệ thống chỉ Super Admin cấp */
const BOARD_CAN_GRANT: Role[] = ["club_leader", "club_vice", "advisor"];
/** "member" đi theo trạng thái tham gia CLB, "project_lead" đi theo dự án — không cấp tay ở đây */
const NOT_GRANTABLE: Role[] = ["member", "project_lead"];

/** Phân quyền (SRS 2.2): xem ai giữ vai trò gì, cấp và gỡ vai trò. Mọi thay đổi đều ghi nhật ký */
@Controller("api/roles")
@UseGuards(AuthGuard)
export class RolesController {
  constructor(
    private readonly roles: RolesService,
    private readonly auth: AuthService,
    private readonly audit: AuditService,
    @InjectModel(M.RoleAssignment) private readonly assignments: Model<RoleAssignment>,
    @InjectModel(M.User) private readonly users: Model<User>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
  ) {}

  private async canGrant(user: AuthUser, role: Role) {
    if (await this.roles.hasGlobal(user.id, ["super_admin"])) return true;
    return BOARD_CAN_GRANT.includes(role) && (await this.roles.hasGlobal(user.id, ["board"]));
  }

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    await this.roles.requireGlobal(user.id, ["super_admin", "board"]);
    const superAdmin = await this.roles.hasGlobal(user.id, ["super_admin"]);
    const rows = await this.assignments.find({ role: { $nin: NOT_GRANTABLE } }).sort({ scope: -1, created_at: 1 }).lean<RoleAssignment[]>();
    const [users, clubs] = await Promise.all([
      this.users.find({ _id: { $in: rows.map((r) => r.user_id) } }, { email: 1 }).lean(),
      this.clubs.find({ status: { $ne: "archived" } }, { name: 1, club_code: 1 }).sort({ sort: 1 }).lean<Club[]>(),
    ]);
    const emailOf = new Map(users.map((u) => [String(u._id), u.email]));
    const clubOf = new Map(clubs.map((c) => [String(c._id), c.name?.vi ?? ""]));
    return {
      items: rows.map((r) => ({
        id: String(r._id), user_id: String(r.user_id), email: emailOf.get(String(r.user_id)) ?? "", role: r.role, scope: r.scope,
        club: r.scope_id ? (clubOf.get(String(r.scope_id)) ?? "") : "",
        removable: (superAdmin || BOARD_CAN_GRANT.includes(r.role as Role)) && !(r.role === "super_admin" && String(r.user_id) === user.id),
      })),
      clubs: clubs.map((c) => ({ id: String(c._id), name: c.name?.vi ?? "", club_code: c.club_code })),
      grantable: (ROLES as readonly Role[]).filter((r) => !NOT_GRANTABLE.includes(r) && (superAdmin || BOARD_CAN_GRANT.includes(r))).map((r) => ({ role: r, label: ROLE_LABELS[r].vi, scope: scopeOf(r) })),
    };
  }

  /** Cấp vai trò cho 1 email. Email chưa có tài khoản → tạo và gửi thư mời đặt mật khẩu */
  @Post()
  async grant(@Body() body: { email?: string; role?: string; club_id?: string }, @CurrentUser() user: AuthUser) {
    const role = String(body?.role) as Role;
    if (!(ROLES as readonly string[]).includes(role) || NOT_GRANTABLE.includes(role)) throw new BadRequestException("Vai trò không hợp lệ");
    if (!(await this.canGrant(user, role))) throw new ForbiddenException("Bạn không có quyền cấp vai trò này");
    const email = String(body?.email ?? "").trim().toLowerCase();
    if (!EMAIL.test(email)) throw new BadRequestException("Email không hợp lệ");
    const scope = scopeOf(role);
    let scope_id: Types.ObjectId | null = null;
    let clubName = "";
    if (scope === "club") {
      const club = Types.ObjectId.isValid(String(body?.club_id)) ? await this.clubs.findOne({ _id: oid(body?.club_id), status: { $ne: "archived" } }, { name: 1 }).lean<Club>() : null;
      if (!club) throw new BadRequestException("Chọn câu lạc bộ cho vai trò này");
      scope_id = club._id;
      clubName = club.name?.vi ?? "";
    }
    const { userId, invited, mailed } = await this.auth.ensureAccount(email, `khu quản trị với vai trò ${ROLE_LABELS[role].vi}`);
    try {
      await this.assignments.create({ user_id: userId, role, scope, scope_id, granted_by: new Types.ObjectId(user.id) });
    } catch (e) {
      if (isDuplicate(e)) throw new BadRequestException("Người này đã có vai trò đó");
      throw e;
    }
    await this.audit.write({ actor: user, action: "role.grant", targetType: "user", targetId: userId, detail: `${email}: ${ROLE_LABELS[role].vi}${clubName ? ` — ${clubName}` : ""}` });
    return { ok: true, text: `Đã cấp vai trò ${ROLE_LABELS[role].vi} cho ${email}.${inviteNote(invited, mailed)}` };
  }

  @Delete(":id")
  async revoke(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const row = await this.assignments.findById(oid(id)).lean<RoleAssignment>();
    if (!row || NOT_GRANTABLE.includes(row.role as Role)) throw new NotFoundException("Không tìm thấy");
    if (!(await this.canGrant(user, row.role as Role))) throw new ForbiddenException("Bạn không có quyền gỡ vai trò này");
    if (row.role === "super_admin" && String(row.user_id) === user.id) throw new BadRequestException("Không tự gỡ vai trò Super Admin của chính mình");
    await this.assignments.deleteOne({ _id: row._id });
    const target = await this.users.findById(row.user_id, { email: 1 }).lean();
    await this.audit.write({ actor: user, action: "role.revoke", targetType: "user", targetId: row.user_id, detail: `${target?.email ?? ""}: ${ROLE_LABELS[row.role as Role].vi}` });
    return { ok: true };
  }
}
