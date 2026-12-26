import { Controller, ForbiddenException, Get, Query, UseGuards } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { M, type AuditLog, type Club, type ClubMembership, type MemberProfile } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { RolesService } from "../access/roles.service";
import { escapeRegex, outAll } from "../common/util";

/** Dashboard quản trị (UI15) và nhật ký hệ thống */
@Controller("api/admin")
@UseGuards(AuthGuard)
export class AdminController {
  constructor(
    private readonly roles: RolesService,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.AuditLog) private readonly logs: Model<AuditLog>,
  ) {}

  /**
   * Số liệu trong phạm vi của người gọi: tổng thành viên, thành viên mới 30 ngày, theo từng CLB, yêu cầu chờ duyệt.
   * (Dự án, sự kiện, minh chứng, yêu cầu chờ RIVA thêm vào khi có các phân hệ đó.)
   */
  @Get("dashboard")
  async dashboard(@CurrentUser() user: AuthUser) {
    const managed = await this.roles.managedClubs(user.id);
    if (managed !== "all" && managed.length === 0) throw new ForbiddenException("Bạn không có quyền làm việc này");
    const scope = managed === "all" ? {} : { club_id: { $in: managed } };
    const since = new Date(Date.now() - 30 * 86400_000);
    const [clubs, groups, activeUsers, newUsers, pending] = await Promise.all([
      this.clubs.find(managed === "all" ? { status: { $ne: "archived" } } : { _id: { $in: managed } }, { name: 1, club_code: 1 }).sort({ sort: 1 }).lean<Club[]>(),
      this.memberships.aggregate<{ _id: { club: unknown; status: string }; n: number }>([{ $match: scope }, { $group: { _id: { club: "$club_id", status: "$status" }, n: { $sum: 1 } } }]),
      this.memberships.distinct("user_id", { ...scope, status: "active" }),
      managed === "all"
        ? this.profiles.countDocuments({ member_code: { $type: "string" }, created_at: { $gte: since } })
        : this.memberships.distinct("user_id", { ...scope, created_at: { $gte: since } }).then((r) => r.length),
      this.memberships.countDocuments({ ...scope, status: "pending" }),
    ]);
    const count = (club: unknown, status: string) => groups.find((g) => String(g._id.club) === String(club) && g._id.status === status)?.n ?? 0;
    return {
      all: managed === "all",
      total_members: managed === "all" ? await this.profiles.countDocuments({ member_code: { $type: "string" } }) : activeUsers.length,
      active_members: activeUsers.length,
      new_members: newUsers,
      pending,
      by_club: clubs.map((c) => ({ id: String(c._id), name: c.name?.vi ?? "", club_code: c.club_code, active: count(c._id, "active"), pending: count(c._id, "pending") })),
    };
  }

  /** Nhật ký hệ thống — chỉ Super Admin / Ban điều hành */
  @Get("audit")
  async audit(@Query() q: { action?: string; q?: string; limit?: string }, @CurrentUser() user: AuthUser) {
    await this.roles.requireGlobal(user.id, ["super_admin", "board"]);
    const filter: Record<string, unknown> = {};
    if (q.action) filter.action = new RegExp(`^${escapeRegex(String(q.action))}`);
    if (q.q) filter.$or = [{ actor_email: new RegExp(escapeRegex(String(q.q).slice(0, 100)), "i") }, { detail: new RegExp(escapeRegex(String(q.q).slice(0, 100)), "i") }];
    return outAll(await this.logs.find(filter).sort({ created_at: -1 }).limit(Math.min(Number(q.limit) || 200, 1000)).lean<AuditLog[]>());
  }
}
