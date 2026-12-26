import { Controller, ForbiddenException, Get, Query, ServiceUnavailableException, UseGuards } from "@nestjs/common";
import { InjectConnection, InjectModel } from "@nestjs/mongoose";
import { Types, type Connection, type Model } from "mongoose";
import { todayVN } from "@clb/shared/domain/project";
import { M, type AuditLog, type Club, type ClubEvent, type ClubMembership, type MemberProfile, type Project } from "../db/schemas";
import { PortfolioService } from "../portfolio/portfolio.service";
import { EventsService } from "../events/events.service";
import { ProjectsService } from "../projects/projects.service";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { RolesService } from "../access/roles.service";
import { escapeRegex, outAll } from "../common/util";

/** Kiểm tra sống cho dịch vụ giám sát (NFR14): 200 khi API và MongoDB đều chạy, 503 khi mất kết nối DB */
@Controller("api/health")
export class HealthController {
  constructor(@InjectConnection() private readonly conn: Connection) {}

  @Get()
  async health() {
    const ok = await Promise.race([this.conn.db!.admin().ping().then(() => true), new Promise<boolean>((r) => setTimeout(() => r(false), 3000))]).catch(() => false);
    if (!ok) throw new ServiceUnavailableException("Không kết nối được cơ sở dữ liệu");
    return { ok: true };
  }
}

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
    @InjectModel(M.Project) private readonly projects: Model<Project>,
    @InjectModel(M.Event) private readonly events: Model<ClubEvent>,
    private readonly projectsService: ProjectsService,
    private readonly eventsService: EventsService,
    private readonly portfolio: PortfolioService,
  ) {}

  private async eventStats(user: AuthUser) {
    const scope = await this.eventsService.scopeFilter(user);
    const count = (f: Record<string, unknown>) => this.events.countDocuments({ $and: [scope, f] });
    const [upcoming, pending] = await Promise.all([count({ status: { $in: ["approved", "ongoing"] }, ends_at: { $gte: new Date() } }), count({ status: "pending" })]);
    return { upcoming, pending };
  }

  /** Số liệu dự án trong phạm vi người gọi được xem (dùng cho cả người chỉ có vai trò RIVA / trưởng dự án / cố vấn) */
  private async projectStats(user: AuthUser) {
    const scope = await this.projectsService.scopeFilter(user);
    const count = (f: Record<string, unknown>) => this.projects.countDocuments({ $and: [scope, f] });
    const [running, overdue, board_review, riva_pending, reporting] = await Promise.all([
      count({ status: "running" }),
      count({ status: { $in: ["approved", "running"] }, end_date: { $lt: todayVN(), $ne: "" } }),
      count({ status: "board_review" }),
      count({ status: "riva_review" }),
      count({ status: "reporting" }),
    ]);
    return { running, overdue, board_review, riva_pending, reporting };
  }

  /**
   * Số liệu trong phạm vi của người gọi: tổng thành viên, thành viên mới 30 ngày, theo từng CLB, yêu cầu chờ duyệt.
   * (Dự án, sự kiện, minh chứng, yêu cầu chờ RIVA thêm vào khi có các phân hệ đó.)
   */
  @Get("dashboard")
  async dashboard(@CurrentUser() user: AuthUser) {
    const managed = await this.roles.managedClubs(user.id);
    const evidenceScope = await this.portfolio.scopeFilter(user);
    const [projects, events, evidence] = await Promise.all([
      this.projectStats(user),
      this.eventStats(user),
      evidenceScope ? this.portfolio.items.countDocuments({ $and: [evidenceScope, { status: { $in: ["submitted", "under_review"] } }] }) : 0,
    ]);
    if (managed !== "all" && managed.length === 0) {
      // không quản lý thành viên nhưng có việc ở khu quản trị (RIVA, cố vấn, trưởng dự án) → chỉ có phần dự án
      const r = await this.roles.of(user.id);
      const lead = await this.projects.exists({ lead_id: new Types.ObjectId(user.id) });
      const owner = await this.events.exists({ owner_id: new Types.ObjectId(user.id) });
      if (!r.riva && !r.advised.length && !lead && !owner) throw new ForbiddenException("Bạn không có quyền làm việc này");
      return { all: false, members: false, total_members: 0, active_members: 0, new_members: 0, pending: 0, by_club: [], projects, events, evidence };
    }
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
      members: true,
      projects,
      events,
      evidence,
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
