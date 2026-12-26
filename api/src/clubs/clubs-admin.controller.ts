import { BadRequestException, Body, Controller, ForbiddenException, Get, HttpCode, NotFoundException, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { ROLE_LABELS, type Role } from "@clb/shared/domain/roles";
import { CLUB_FIELDS } from "@clb/shared/blueprints/club";
import { fieldsToZod } from "@clb/shared/blueprints/to-zod";
import { M, type Club, type ClubMembership, type MemberProfile, type RoleAssignment, type Site, type User } from "../db/schemas";
import { AuditService } from "../audit/audit.service";
import { NotificationsService } from "../notify/notifications.service";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { RolesService } from "../access/roles.service";
import { isDuplicate, oid, out, outAll, parse } from "../common/util";
import { revalidateSite } from "../sites/notify";

const MANAGERS = ["super_admin", "board"] as const;

/**
 * Quản trị thông tin CLB (SRS 1.3, 3.3): Super Admin và Ban điều hành tạo, sửa, tạm dừng, mở thêm CLB
 * mà không cần sửa code. Chủ nhiệm / phó chủ nhiệm sửa nội dung giới thiệu, mở / đóng tuyển và gửi thông báo cho CLB của mình,
 * nhưng không đổi được mã, đường dẫn, trạng thái hoạt động. Không xoá hẳn CLB — chuyển trạng thái "archived" để giữ dữ liệu đã phát sinh (SRS 6.3).
 */
@Controller("api/clubs")
@UseGuards(AuthGuard)
export class ClubsAdminController {
  constructor(
    private readonly roles: RolesService,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.Site) private readonly sites: Model<Site>,
    @InjectModel(M.RoleAssignment) private readonly assignments: Model<RoleAssignment>,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
    @InjectModel(M.User) private readonly users: Model<User & { _id: Types.ObjectId }>,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
    private readonly audit: AuditService,
    private readonly notify: NotificationsService,
  ) {}

  /** "all" hoặc danh sách CLB mình phụ trách; không phụ trách CLB nào → 403 */
  private async scope(user: AuthUser) {
    const managed = await this.roles.managedClubs(user.id);
    if (managed !== "all" && managed.length === 0) throw new ForbiddenException("Bạn không có quyền làm việc này");
    return managed;
  }

  private async mine(id: string, user: AuthUser) {
    const managed = await this.scope(user);
    const club = await this.clubs.findById(oid(id)).lean<Club>();
    if (!club || (managed !== "all" && !managed.some((c) => c.equals(club._id)))) throw new NotFoundException("Không có câu lạc bộ này");
    return { club, full: managed === "all" };
  }

  /** Chỉ giữ các trường đã khai báo ở CLUB_FIELDS */
  private clean(body: unknown) {
    const data = parse(fieldsToZod(CLUB_FIELDS), body, true) as Record<string, unknown>;
    return Object.fromEntries(Object.keys(CLUB_FIELDS).map((k) => [k, data[k]]));
  }

  /** Báo trang web làm mới danh sách CLB */
  private async refresh() {
    const site = await this.sites.findOne({ blueprint: "clb" }).lean<Site>();
    return site ? revalidateSite(site) : { ok: false, reason: "Chưa có site" };
  }

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const managed = await this.scope(user);
    return outAll(await this.clubs.find(managed === "all" ? {} : { _id: { $in: managed } }).sort({ sort: 1, club_code: 1 }).lean<Club[]>());
  }

  @Get(":id")
  async one(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const { club, full } = await this.mine(id, user);
    // ban chủ nhiệm và cố vấn (SRS 3.3) + số thành viên
    const rows = await this.assignments.find({ scope: "club", scope_id: club._id, role: { $in: ["club_leader", "club_vice", "advisor"] } }).lean<RoleAssignment[]>();
    const ids = rows.map((r) => r.user_id);
    const [profiles, users, members] = await Promise.all([
      this.profiles.find({ user_id: { $in: ids } }, { user_id: 1, full_name: 1 }).lean(),
      this.users.find({ _id: { $in: ids } }, { email: 1 }).lean(),
      this.memberships.countDocuments({ club_id: club._id, status: "active" }),
    ]);
    const nameOf = new Map(profiles.map((p) => [String(p.user_id), p.full_name]));
    const emailOf = new Map(users.map((u) => [String(u._id), u.email]));
    return {
      ...out(club), full, members,
      board: rows.map((r) => ({ role: r.role, label: ROLE_LABELS[r.role as Role].vi, name: nameOf.get(String(r.user_id)) ?? "", email: emailOf.get(String(r.user_id)) ?? "" })),
    };
  }

  /** Gửi thông báo cho mọi thành viên đang hoạt động của CLB (lịch sinh hoạt, tin của CLB — SRS 3.9) */
  @Post(":id/announce")
  @HttpCode(200)
  async announce(@Param("id") id: string, @Body() body: { title?: string; body?: string }, @CurrentUser() user: AuthUser) {
    const { club } = await this.mine(id, user);
    const title = String(body?.title ?? "").trim().slice(0, 150);
    const text = String(body?.body ?? "").trim().slice(0, 3000);
    if (!title || !text) throw new BadRequestException("Cần nhập tiêu đề và nội dung");
    const to = await this.memberships.distinct("user_id", { club_id: club._id, status: "active" });
    await this.notify.send(to, { type: "club.announce", title: { vi: `${club.name?.vi}: ${title}`, en: `${club.name?.en || club.name?.vi}: ${title}` }, body: { vi: text, en: text }, link: "/tai-khoan/thong-bao" });
    await this.audit.write({ actor: user, action: "club.announce", targetType: "club", targetId: club._id, detail: `${title} — ${to.length} người nhận` });
    return { ok: true, sent: to.length };
  }

  @Post()
  async create(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.roles.requireGlobal(user.id, MANAGERS);
    try {
      const club = await this.clubs.create(this.clean(body));
      const sync = await this.refresh();
      return { ok: true, id: String(club._id), synced: sync.ok };
    } catch (e) {
      if (isDuplicate(e)) throw new BadRequestException("Mã CLB hoặc mã trong đường dẫn đã có, chọn mã khác");
      throw e;
    }
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    const { club, full } = await this.mine(id, user);
    try {
      const data = this.clean(body);
      // chủ nhiệm không đổi được mã, đường dẫn, trạng thái hoạt động, thứ tự
      if (!full) Object.assign(data, { club_code: club.club_code, slug: club.slug, status: club.status, sort: club.sort, manages_library: club.manages_library, portfolio_category: club.portfolio_category });
      await this.clubs.updateOne({ _id: club._id }, { $set: data });
    } catch (e) {
      if (isDuplicate(e)) throw new BadRequestException("Mã CLB hoặc mã trong đường dẫn đã có, chọn mã khác");
      throw e;
    }
    const sync = await this.refresh();
    return { ok: true, id, synced: sync.ok };
  }
}
