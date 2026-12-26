import { BadRequestException, Controller, ForbiddenException, Get, NotFoundException, Query, Res, UseGuards } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Response } from "express";
import { Types, type Model } from "mongoose";
import { EVENT_LABELS } from "@clb/shared/domain/event";
import { PROJECT_LABELS, RIVA_LABELS, todayVN } from "@clb/shared/domain/project";
import { M, type Club, type ClubEvent, type ClubMembership, type EventRegistration, type PortfolioItem, type Project, type Task } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { RolesService } from "../access/roles.service";
import { AuditService } from "../audit/audit.service";
import { PeopleService } from "../common/people.service";
import { sendExcel, vnTime } from "../common/excel";
import { dmy, oid } from "../common/util";

type Q = { from?: string; to?: string; club?: string };
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Báo cáo thống kê (UI23, RIVA07): theo khoảng ngày và CLB. Màn hình và file Excel dùng CÙNG một hàm tính nên luôn khớp bộ lọc (TC15).
 * Ban điều hành và Đại diện RIVA: mọi CLB; ban chủ nhiệm: CLB mình.
 */
@Controller("api/reports")
@UseGuards(AuthGuard)
export class ReportsController {
  constructor(
    private readonly roles: RolesService,
    private readonly people: PeopleService,
    private readonly audit: AuditService,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
    @InjectModel(M.Project) private readonly projects: Model<Project>,
    @InjectModel(M.Task) private readonly tasks: Model<Task>,
    @InjectModel(M.Event) private readonly events: Model<ClubEvent>,
    @InjectModel(M.EventRegistration) private readonly regs: Model<EventRegistration>,
    @InjectModel(M.PortfolioItem) private readonly portfolio: Model<PortfolioItem>,
  ) {}

  private async build(q: Q, user: AuthUser) {
    const r = await this.roles.of(user.id);
    const all = r.board || r.riva;
    if (!all && !r.managed.length) throw new ForbiddenException("Bạn không có quyền làm việc này");
    const today = todayVN();
    const from = q.from || `${today.slice(0, 7)}-01`;
    const to = q.to || today;
    if (!DAY.test(from) || !DAY.test(to) || Number.isNaN(Date.parse(from)) || Number.isNaN(Date.parse(to)) || to < from) throw new BadRequestException("Khoảng thời gian không hợp lệ");
    const choices = await this.clubs.find(all ? { status: { $ne: "archived" } } : { _id: { $in: r.managed } }, { name: 1, club_code: 1 }).sort({ sort: 1 }).lean<Club[]>();
    let clubs = choices;
    if (q.club) {
      const id = oid(q.club);
      clubs = choices.filter((c) => c._id.equals(id));
      if (!clubs.length) throw new NotFoundException("Không tìm thấy");
    }
    const ids = clubs.map((c) => c._id);
    const range = { $gte: new Date(`${from}T00:00:00+07:00`), $lt: new Date(new Date(`${to}T00:00:00+07:00`).getTime() + 86400_000) };
    const inClubs = { club_id: { $in: ids } };

    const [active, joined, projects, events, doneTasks, dueTasks, verified] = await Promise.all([
      this.memberships.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { ...inClubs, status: "active" } }, { $group: { _id: "$club_id", n: { $sum: 1 } } }]),
      this.memberships.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { ...inClubs, status: "active", $or: [{ decided_at: range }, { decided_at: null, created_at: range }] } }, { $group: { _id: "$club_id", n: { $sum: 1 } } }]),
      // dự án có thời gian thực hiện giao với kỳ báo cáo, bỏ bản nháp
      this.projects.find({ ...inClubs, status: { $ne: "draft" }, start_date: { $lte: to }, end_date: { $gte: from } }).sort({ start_date: 1 }).lean<Project[]>(),
      this.events.find({ ...inClubs, status: { $in: ["approved", "ongoing", "ended"] }, starts_at: range }).sort({ starts_at: 1 }).lean<ClubEvent[]>(),
      this.tasks.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { ...inClubs, status: "done", done_at: range } }, { $group: { _id: "$club_id", n: { $sum: 1 } } }]),
      this.tasks.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { ...inClubs, status: { $in: ["todo", "doing", "changes"] }, due_date: { $gte: from, $lte: to, $lt: today } } }, { $group: { _id: "$club_id", n: { $sum: 1 } } }]),
      this.portfolio.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { ...inClubs, status: "verified", verified_at: range } }, { $group: { _id: "$club_id", n: { $sum: 1 } } }]),
    ]);
    const regs = await this.regs.aggregate<{ _id: Types.ObjectId; registered: number; attended: number; rating: number | null }>([
      { $match: { event_id: { $in: events.map((e) => e._id) }, status: { $in: ["pending", "confirmed"] } } },
      { $group: { _id: "$event_id", registered: { $sum: 1 }, attended: { $sum: { $cond: [{ $ne: ["$attended_at", null] }, 1, 0] } }, rating: { $avg: "$survey.rating" } } },
    ]);
    const regOf = new Map(regs.map((x) => [String(x._id), x]));
    const nameOf = await this.people.names(projects.map((p) => p.lead_id));
    const num = (rows: { _id: Types.ObjectId; n: number }[], id: Types.ObjectId) => rows.find((x) => x._id.equals(id))?.n ?? 0;
    const eventRows = events.map((e) => {
      const g = regOf.get(String(e._id));
      return { club_id: String(e.club_id), event_code: e.event_code, name: e.name?.vi ?? "", starts_at: e.starts_at, status: e.status, registered: g?.registered ?? 0, attended: g?.attended ?? 0, rating: g?.rating ? Math.round(g.rating * 10) / 10 : null };
    });
    const clubName = new Map(choices.map((c) => [String(c._id), c.name?.vi ?? ""]));
    // Đại diện RIVA: số tổng hợp của mọi CLB, nhưng chi tiết chỉ gồm dự án đã gửi RIVA hoặc đã công khai (SRS 2.2)
    const detail = (p: Project) => r.board || r.managed.some((c) => c.equals(p.club_id)) || p.riva_status !== "none" || (p.visibility === "public" && ["approved", "running", "reporting", "completed"].includes(p.status));
    const byClub = clubs.map((c) => {
      const ps = projects.filter((p) => p.club_id.equals(c._id));
      const es = eventRows.filter((e) => e.club_id === String(c._id));
      return {
        id: String(c._id), club: c.name?.vi ?? "", members: num(active, c._id), new_members: num(joined, c._id), projects: ps.length, projects_done: ps.filter((p) => p.status === "completed").length,
        tasks_done: num(doneTasks, c._id), tasks_overdue: num(dueTasks, c._id), events: es.length, attended: es.reduce((s, e) => s + e.attended, 0), verified: num(verified, c._id),
      };
    });
    const sum = (k: "members" | "new_members" | "projects" | "projects_done" | "tasks_done" | "tasks_overdue" | "events" | "attended" | "verified") => byClub.reduce((s, c) => s + c[k], 0);
    return {
      from, to, club: q.club ?? "", clubs: choices.map((c) => ({ id: String(c._id), name: c.name?.vi ?? "", club_code: c.club_code })),
      // tổng "members" đếm lượt tham gia: 1 người ở 2 CLB tính 2 lượt
      totals: { members: sum("members"), new_members: sum("new_members"), projects: sum("projects"), projects_done: sum("projects_done"), tasks_done: sum("tasks_done"), tasks_overdue: sum("tasks_overdue"), events: sum("events"), attended: sum("attended"), verified: sum("verified") },
      by_club: byClub,
      projects: projects.filter((p) => detail(p)).map((p) => ({ project_code: p.project_code, name: p.name?.vi ?? "", club: clubName.get(String(p.club_id)) ?? "", lead: nameOf(p.lead_id)?.name ?? "", start_date: p.start_date, end_date: p.end_date, status: p.status, riva_status: p.riva_status, riva_comment: p.riva_comment, result: p.result })),
      events: eventRows.map((e) => ({ ...e, club: clubName.get(e.club_id) ?? "" })),
    };
  }

  @Get()
  report(@Query() q: Q, @CurrentUser() user: AuthUser) {
    return this.build(q, user);
  }

  @Get("export.xlsx")
  async export(@Query() q: Q, @CurrentUser() user: AuthUser, @Res() res: Response) {
    const d = await this.build(q, user);
    const clubLabel = d.club ? d.by_club[0].club : "Tất cả";
    await this.audit.write({ actor: user, action: "report.export", detail: `${d.from} → ${d.to}, ${clubLabel}` });
    const head = [{ header: "Câu lạc bộ", width: 34 }, ...["Lượt thành viên đang hoạt động", "Thành viên mới trong kỳ", "Dự án trong kỳ", "Dự án đã nghiệm thu", "Nhiệm vụ hoàn thành", "Nhiệm vụ quá hạn", "Sự kiện", "Lượt có mặt", "Nội dung hồ sơ được xác nhận"].map((h) => ({ header: h, width: 18 }))];
    const cells = (c: { members: number; new_members: number; projects: number; projects_done: number; tasks_done: number; tasks_overdue: number; events: number; attended: number; verified: number }) => [c.members, c.new_members, c.projects, c.projects_done, c.tasks_done, c.tasks_overdue, c.events, c.attended, c.verified];
    await sendExcel(res, `bao-cao-${d.from}-${d.to}.xlsx`, [
      { name: "Bộ lọc", columns: [{ header: "Mục", width: 20 }, { header: "Giá trị", width: 40 }], rows: [["Từ ngày", dmy(d.from)], ["Đến ngày", dmy(d.to)], ["Câu lạc bộ", clubLabel], ["Xuất lúc", vnTime(new Date())]] },
      { name: "Tổng hợp theo CLB", columns: head, rows: [...d.by_club.map((c) => [c.club, ...cells(c)]), ["Tổng cộng", ...cells(d.totals)]] },
      { name: "Dự án", columns: ["Mã", "Tên", "Câu lạc bộ", "Trưởng dự án", "Bắt đầu", "Kết thúc dự kiến", "Trạng thái", "RIVA", "Nhận xét của RIVA", "Kết quả"].map((h) => ({ header: h, width: 24 })), rows: d.projects.map((p) => [p.project_code, p.name, p.club, p.lead, dmy(p.start_date), dmy(p.end_date), PROJECT_LABELS[p.status as keyof typeof PROJECT_LABELS].vi, RIVA_LABELS[p.riva_status as keyof typeof RIVA_LABELS].vi, p.riva_comment, p.result]) },
      { name: "Sự kiện", columns: ["Mã", "Tên", "Câu lạc bộ", "Bắt đầu", "Trạng thái", "Đăng ký", "Có mặt", "Điểm khảo sát"].map((h) => ({ header: h, width: 24 })), rows: d.events.map((e) => [e.event_code, e.name, e.club, vnTime(e.starts_at), EVENT_LABELS[e.status as keyof typeof EVENT_LABELS].vi, e.registered, e.attended, e.rating]) },
    ]);
  }
}
