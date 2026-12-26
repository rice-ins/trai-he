import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, NotFoundException, Param, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import {
  PROJECT_ACTIONS, PROJECT_KINDS, PROJECT_PUBLIC_STATUSES, PROJECT_STATUSES, projectActionsFor, projectSchema, taskActionsFor, taskDisplayStatus, todayVN,
  type ProjectAction, type ProjectInput, type ProjectStatus, type TaskStatus,
} from "@clb/shared/domain/project";
import { M, type ApprovalRecord, type Club, type ClubMembership, type Project, type ProjectMember, type RoleAssignment, type Task } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { RolesService } from "../access/roles.service";
import { AuditService } from "../audit/audit.service";
import { FilesService } from "../files/files.service";
import { NotificationsService } from "../notify/notifications.service";
import { escapeRegex, oid, parse } from "../common/util";
import { ProjectsService, type ProjectAccess } from "./projects.service";

type Filters = { club?: string; status?: string; kind?: string; q?: string; riva?: string; overdue?: string };
const CLOSED: ProjectStatus[] = ["completed", "rejected", "cancelled"];
const UPLOAD = { limits: { fileSize: 20 * 1024 * 1024 }, defParamCharset: "utf8" as const };
export const isOverdue = (p: Pick<Project, "status" | "end_date">, today = todayVN()) => (p.status === "running" || p.status === "approved") && !!p.end_date && p.end_date < today;

/**
 * Dự án và kế hoạch hoạt động (SRS 3.4, UI18). Quyền xem / sửa / duyệt quyết định ở ProjectsService:
 * chủ nhiệm chỉ thấy dự án của CLB mình, RIVA chỉ thấy dự án đã gửi RIVA, thành viên chỉ thấy dự án mình tham gia.
 */
@Controller("api/projects")
@UseGuards(AuthGuard)
export class ProjectsController {
  constructor(
    private readonly service: ProjectsService,
    private readonly roles: RolesService,
    private readonly audit: AuditService,
    private readonly files: FilesService,
    private readonly notify: NotificationsService,
    @InjectModel(M.Project) private readonly projects: Model<Project>,
    @InjectModel(M.ProjectMember) private readonly members: Model<ProjectMember>,
    @InjectModel(M.Task) private readonly tasks: Model<Task>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
    @InjectModel(M.RoleAssignment) private readonly assignments: Model<RoleAssignment>,
    @InjectModel(M.ApprovalRecord) private readonly records: Model<ApprovalRecord>,
    @InjectModel(M.Counter) private readonly counters: Model<{ _id: string; seq: number }>,
  ) {}

  private async clubNames(ids: Types.ObjectId[]) {
    const rows = await this.clubs.find({ _id: { $in: ids } }, { name: 1, club_code: 1, slug: 1 }).lean<Club[]>();
    const map = new Map(rows.map((c) => [String(c._id), { id: String(c._id), name: c.name?.vi ?? "", name_en: c.name?.en ?? "", club_code: c.club_code, slug: c.slug }]));
    return (id: Types.ObjectId) => map.get(String(id)) ?? { id: String(id), name: "", name_en: "", club_code: "", slug: "" };
  }

  /** CLB người này được tạo dự án: mọi CLB (Ban điều hành) hoặc CLB mình làm chủ nhiệm / phó chủ nhiệm */
  private async creatableClubs(user: AuthUser) {
    const r = await this.roles.of(user.id);
    return this.clubs.find(r.board ? { status: { $ne: "archived" } } : { _id: { $in: r.managed }, status: { $ne: "archived" } }, { name: 1, club_code: 1 }).sort({ sort: 1 }).lean<Club[]>();
  }

  @Get()
  async list(@Query() q: Filters, @CurrentUser() user: AuthUser) {
    const and: Record<string, unknown>[] = [await this.service.scopeFilter(user)];
    if (q.club) and.push({ club_id: oid(q.club) });
    if (q.status) {
      if (!(PROJECT_STATUSES as readonly string[]).includes(q.status)) throw new BadRequestException("Trạng thái không hợp lệ");
      and.push({ status: q.status });
    }
    if (q.kind && (PROJECT_KINDS as readonly string[]).includes(q.kind)) and.push({ kind: q.kind });
    if (q.riva === "pending") and.push({ status: "riva_review" });
    else if (q.riva === "all") and.push({ riva_status: { $ne: "none" } });
    if (q.overdue) and.push({ status: { $in: ["approved", "running"] }, end_date: { $lt: todayVN(), $ne: "" } });
    const text = String(q.q ?? "").trim().slice(0, 100);
    if (text) {
      const rx = new RegExp(escapeRegex(text), "i");
      and.push({ $or: [{ "name.vi": rx }, { "name.en": rx }, { project_code: rx }] });
    }
    const rows = await this.projects.find({ $and: and }).sort({ created_at: -1 }).limit(500).lean<Project[]>();
    const [nameOf, clubOf, creatable, counts] = await Promise.all([
      this.service.names(rows.map((r) => r.lead_id)),
      this.clubNames(rows.map((r) => r.club_id)),
      this.creatableClubs(user),
      this.tasks.aggregate<{ _id: Types.ObjectId; total: number; done: number }>([
        { $match: { project_id: { $in: rows.map((r) => r._id) }, status: { $ne: "cancelled" } } },
        { $group: { _id: "$project_id", total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] } } } },
      ]),
    ]);
    const countOf = new Map(counts.map((c) => [String(c._id), c]));
    const clubIds = [...new Set(rows.map((r) => String(r.club_id)))];
    return {
      items: rows.map((p) => ({
        id: String(p._id), project_code: p.project_code, kind: p.kind, name: p.name, club: clubOf(p.club_id), lead: nameOf(p.lead_id), start_date: p.start_date, end_date: p.end_date,
        status: p.status, riva_status: p.riva_status, needs_riva_review: p.needs_riva_review, visibility: p.visibility, overdue: isOverdue(p),
        tasks_total: countOf.get(String(p._id))?.total ?? 0, tasks_done: countOf.get(String(p._id))?.done ?? 0,
      })),
      clubs: clubIds.map((id) => clubOf(new Types.ObjectId(id))),
      can_create: creatable.length > 0,
    };
  }

  /** Dữ liệu cho form tạo / sửa: CLB được chọn và người có thể làm trưởng dự án, cố vấn, thành viên */
  @Get("options")
  async options(@Query("club") club: string, @CurrentUser() user: AuthUser) {
    const creatable = await this.creatableClubs(user);
    if (!creatable.length) throw new ForbiddenException("Bạn không có quyền làm việc này");
    const all = await this.clubs.find({ status: { $ne: "archived" } }, { name: 1, club_code: 1 }).sort({ sort: 1 }).lean<Club[]>();
    const ref = (c: Club) => ({ id: String(c._id), name: c.name?.vi ?? "", club_code: c.club_code });
    const clubId = club && creatable.some((c) => String(c._id) === club) ? new Types.ObjectId(club) : null;
    return { clubs: creatable.map(ref), all_clubs: all.map(ref), people: clubId ? await this.candidates([clubId]) : [] };
  }

  /** Người có thể tham gia dự án: thành viên đang hoạt động, ban chủ nhiệm, cố vấn của các CLB chủ trì / phối hợp */
  private async candidates(clubIds: Types.ObjectId[]) {
    const [active, staff] = await Promise.all([
      this.memberships.distinct("user_id", { club_id: { $in: clubIds }, status: "active" }),
      this.assignments.find({ scope: "club", scope_id: { $in: clubIds }, role: { $in: ["club_leader", "club_vice", "advisor"] } }, { user_id: 1, role: 1 }).lean(),
    ]);
    const nameOf = await this.service.names([...active, ...staff.map((s) => s.user_id)]);
    const advisors = new Set(staff.filter((s) => s.role === "advisor").map((s) => String(s.user_id)));
    const ids = [...new Set([...active.map(String), ...staff.map((s) => String(s.user_id))])];
    return ids.map((id) => ({ ...nameOf(new Types.ObjectId(id))!, advisor: advisors.has(id) })).sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }

  /** Kiểm tra dữ liệu dự án theo quyền của người gọi; trả các trường để ghi */
  private async prepare(d: ProjectInput, user: AuthUser) {
    const creatable = await this.creatableClubs(user);
    if (!creatable.some((c) => String(c._id) === d.club_id)) throw new ForbiddenException("Bạn chỉ tạo được dự án cho câu lạc bộ mình phụ trách");
    const club = new Types.ObjectId(d.club_id);
    const partners = [...new Set(d.partner_club_ids)].filter((c) => c !== d.club_id).map((c) => new Types.ObjectId(c));
    if (partners.length && (await this.clubs.countDocuments({ _id: { $in: partners }, status: { $ne: "archived" } })) !== partners.length) throw new BadRequestException("CLB phối hợp không hợp lệ");
    const people = await this.candidates([club, ...partners]);
    if (!people.some((x) => x.id === d.lead_id)) throw new BadRequestException("Trưởng dự án phải là thành viên đang hoạt động hoặc ban chủ nhiệm của CLB");
    if (d.advisor_id && !people.some((x) => x.id === d.advisor_id)) throw new BadRequestException("Cố vấn phải thuộc CLB chủ trì hoặc CLB phối hợp");
    return {
      kind: d.kind, name: { vi: d.name_vi, en: d.name_en }, club_id: club, partner_club_ids: partners, lead_id: new Types.ObjectId(d.lead_id), advisor_id: d.advisor_id ? new Types.ObjectId(d.advisor_id) : null,
      goals: d.goals, content: d.content, beneficiaries: d.beneficiaries, start_date: d.start_date, end_date: d.end_date, budget: d.budget, outputs: d.outputs,
      visibility: d.visibility, needs_riva_review: d.needs_riva_review,
    };
  }

  /** Trưởng dự án luôn là thành viên dự án và giữ vai trò "project_lead" trong phạm vi dự án đó */
  private async syncLead(projectId: Types.ObjectId, lead: Types.ObjectId, previous?: Types.ObjectId) {
    if (previous && !previous.equals(lead)) {
      await this.members.updateOne({ project_id: projectId, user_id: previous }, { role: "member" });
      await this.roles.setScoped(previous, "project_lead", "project", projectId, false);
    }
    await this.members.updateOne({ project_id: projectId, user_id: lead }, { $set: { role: "lead" }, $setOnInsert: { created_at: new Date() } }, { upsert: true });
    await this.roles.setScoped(lead, "project_lead", "project", projectId, true);
  }

  @Post()
  async create(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    const data = await this.prepare(parse(projectSchema, body), user);
    const year = todayVN().slice(0, 4);
    const prefix = data.kind === "plan" ? "KH" : "DA";
    const c = await this.counters.findOneAndUpdate({ _id: `${prefix}-${year}` }, { $inc: { seq: 1 } }, { upsert: true, new: true }).lean();
    const project_code = `${prefix}-${year}-${String(c!.seq).padStart(4, "0")}`;
    const p = await this.projects.create({ ...data, project_code, created_by: new Types.ObjectId(user.id) });
    await this.syncLead(p._id, data.lead_id);
    await this.records.create({ subject_type: "project", subject_id: p._id, user_id: data.lead_id, club_id: data.club_id, actor_id: new Types.ObjectId(user.id), action: "create", previous_status: "", new_status: "draft", comment: "" });
    await this.audit.write({ actor: user, action: "project.create", targetType: "project", targetId: p._id, detail: `${project_code}: ${data.name.vi}` });
    return { ok: true, id: String(p._id), project_code };
  }

  /** Sửa nội dung: phía CLB chỉ sửa khi còn nháp / đang chỉnh sửa; Ban điều hành sửa được tới khi dự án đóng */
  @Patch(":id")
  async update(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    const { p, access } = await this.service.load(id, user);
    const status = p.status as ProjectStatus;
    const ok = access.actors.includes("board") ? !CLOSED.includes(status) : access.actors.includes("lead") && (status === "draft" || status === "revision");
    if (!ok) throw new ForbiddenException(access.actors.includes("lead") ? "Dự án đã gửi xem xét nên không sửa được. Cần sửa thì đề nghị Ban điều hành trả lại." : "Bạn không có quyền làm việc này");
    const d = parse(projectSchema, body);
    if (d.club_id !== String(p.club_id) || d.kind !== p.kind) throw new BadRequestException("Không đổi được CLB chủ trì và loại sau khi tạo");
    // trưởng dự án (không phải ban chủ nhiệm) sửa dự án của mình: kiểm tra theo CLB chủ trì, không theo CLB mình quản lý
    const data = access.actors.includes("board") || (await this.roles.canManageClub(user.id, p.club_id)) ? await this.prepare(d, user) : await this.prepareAsLead(d, p, user);
    // đã qua bước xem xét thì không tự bỏ / thêm yêu cầu RIVA xem xét
    if (status !== "draft" && status !== "revision") data.needs_riva_review = p.needs_riva_review;
    await this.projects.updateOne({ _id: p._id }, { $set: data });
    await this.syncLead(p._id, data.lead_id, p.lead_id);
    await this.audit.write({ actor: user, action: "project.update", targetType: "project", targetId: p._id, detail: p.project_code });
    return { ok: true, id };
  }

  private async prepareAsLead(d: ProjectInput, p: Project, user: AuthUser) {
    if (d.lead_id !== user.id) throw new ForbiddenException("Chỉ ban chủ nhiệm đổi được trưởng dự án");
    const partners = p.partner_club_ids;
    return {
      kind: p.kind, name: { vi: d.name_vi, en: d.name_en }, club_id: p.club_id, partner_club_ids: partners, lead_id: p.lead_id, advisor_id: p.advisor_id ?? null,
      goals: d.goals, content: d.content, beneficiaries: d.beneficiaries, start_date: d.start_date, end_date: d.end_date, budget: d.budget, outputs: d.outputs,
      visibility: d.visibility, needs_riva_review: d.needs_riva_review,
    };
  }

  @Get(":id")
  async one(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const { p, access } = await this.service.load(id, user);
    const uid = new Types.ObjectId(user.id);
    const manage = access.actors.includes("lead") || access.actors.includes("board");
    // thành viên dự án chỉ thấy nhiệm vụ của mình; người quản lý, cố vấn, RIVA thấy tất cả
    const onlyMine = !manage && access.member && !access.actors.length;
    const [team, tasks, history] = await Promise.all([
      this.members.find({ project_id: p._id }).sort({ created_at: 1 }).lean<ProjectMember[]>(),
      this.tasks.find({ project_id: p._id, ...(onlyMine && { assignee_id: uid }) }).sort({ due_date: 1 }).lean<Task[]>(),
      this.records.find({ subject_type: "project", subject_id: p._id }).sort({ created_at: -1 }).limit(100).lean<ApprovalRecord[]>(),
    ]);
    const [nameOf, clubOf] = await Promise.all([
      this.service.names([p.lead_id, p.advisor_id, ...team.map((t) => t.user_id), ...tasks.flatMap((t) => [t.assignee_id, t.assigner_id]), ...history.map((h) => h.actor_id)]),
      this.clubNames([p.club_id, ...p.partner_club_ids]),
    ]);
    const status = p.status as ProjectStatus;
    const live = tasks.filter((t) => t.status !== "cancelled");
    return {
      id: String(p._id), project_code: p.project_code, kind: p.kind, name: p.name, club: clubOf(p.club_id), partner_clubs: p.partner_club_ids.map(clubOf),
      lead: nameOf(p.lead_id), advisor: nameOf(p.advisor_id), goals: p.goals, content: p.content, beneficiaries: p.beneficiaries, start_date: p.start_date, end_date: p.end_date,
      budget: p.budget, outputs: p.outputs, visibility: p.visibility, needs_riva_review: p.needs_riva_review, status, riva_status: p.riva_status,
      last_comment: p.last_comment, riva_comment: p.riva_comment, result: p.result, completed_at: p.completed_at, created_at: p.created_at, overdue: isOverdue(p),
      attachments: p.attachments.map((a) => ({ file_id: a.file_id, name: a.name, url: this.files.signDocLink(a.file_id) })),
      team: team.map((m) => ({ ...nameOf(m.user_id)!, role: m.role })),
      tasks: await Promise.all(tasks.map(async (t) => ({
        id: String(t._id), title: t.title, assignee: nameOf(t.assignee_id), assigner: nameOf(t.assigner_id), start_date: t.start_date, due_date: t.due_date, priority: t.priority,
        status: t.status, display_status: taskDisplayStatus(t), progress: t.progress, actions: taskActionsFor(t.status as TaskStatus, await this.service.taskActors(user, t, access)),
      }))),
      progress: live.length ? Math.round((live.filter((t) => t.status === "done").length / live.length) * 100) : 0,
      history: history.map((h) => ({ id: String(h._id), at: h.created_at, action: h.action, previous_status: h.previous_status, new_status: h.new_status, comment: h.comment, actor: nameOf(h.actor_id)?.name ?? "" })),
      actions: projectActionsFor(status, access.actors),
      can: {
        edit: access.actors.includes("board") ? !CLOSED.includes(status) : access.actors.includes("lead") && (status === "draft" || status === "revision"),
        manage_team: manage && !CLOSED.includes(status),
        add_task: manage && (status === "approved" || status === "running"),
        riva_note: access.actors.includes("riva"),
      },
    };
  }

  @Post(":id/transition")
  @HttpCode(200)
  async transition(@Param("id") id: string, @Body() body: { action?: string; comment?: string }, @CurrentUser() user: AuthUser) {
    const action = String(body?.action) as ProjectAction;
    if (!PROJECT_ACTIONS.includes(action)) throw new BadRequestException("Thao tác không hợp lệ");
    const p = await this.service.transition(id, action, user, body?.comment ?? "");
    return { ok: true, status: p.status, riva_status: p.riva_status };
  }

  /** RIVA ghi nhận xét, đánh giá chất lượng (RIVA06) — bất cứ lúc nào sau khi dự án được gửi RIVA */
  @Post(":id/riva-note")
  @HttpCode(200)
  async rivaNote(@Param("id") id: string, @Body() body: { comment?: string }, @CurrentUser() user: AuthUser) {
    const { p, access } = await this.service.load(id, user);
    if (!access.actors.includes("riva")) throw new ForbiddenException("Bạn không có quyền làm việc này");
    const comment = String(body?.comment ?? "").trim().slice(0, 5000);
    if (!comment) throw new BadRequestException("Cần ghi nhận xét");
    await this.projects.updateOne({ _id: p._id }, { riva_comment: comment });
    await this.records.create({ subject_type: "project", subject_id: p._id, user_id: p.lead_id, club_id: p.club_id, actor_id: new Types.ObjectId(user.id), action: "riva_note", previous_status: p.status, new_status: p.status, comment });
    await this.audit.write({ actor: user, action: "project.riva_note", targetType: "project", targetId: p._id, detail: p.project_code });
    return { ok: true };
  }

  private async manageable(id: string, user: AuthUser) {
    const { p, access } = await this.service.load(id, user);
    if (!access.actors.includes("lead") && !access.actors.includes("board")) throw new ForbiddenException("Bạn không có quyền làm việc này");
    if (CLOSED.includes(p.status as ProjectStatus)) throw new BadRequestException("Dự án đã đóng");
    return p;
  }

  /** Người có thể thêm vào dự án */
  @Get(":id/candidates")
  async candidatesOf(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const p = await this.manageable(id, user);
    const current = new Set((await this.members.distinct("user_id", { project_id: p._id })).map(String));
    return (await this.candidates([p.club_id, ...p.partner_club_ids])).map((x) => ({ ...x, in_team: current.has(x.id) }));
  }

  @Post(":id/members")
  async addMember(@Param("id") id: string, @Body() body: { user_id?: string }, @CurrentUser() user: AuthUser) {
    const p = await this.manageable(id, user);
    const target = oid(body?.user_id);
    if (!(await this.candidates([p.club_id, ...p.partner_club_ids])).some((x) => x.id === String(target))) throw new BadRequestException("Chỉ thêm được thành viên đang hoạt động của CLB chủ trì hoặc CLB phối hợp");
    const r = await this.members.updateOne({ project_id: p._id, user_id: target }, { $setOnInsert: { role: "member", created_at: new Date() } }, { upsert: true });
    if (r.upsertedCount)
      await this.notify.send([target], {
        type: "project.member_add", link: "/tai-khoan/du-an",
        title: { vi: "Bạn được thêm vào một dự án", en: "You were added to a project" },
        body: { vi: `${p.project_code} — ${p.name?.vi}`, en: `${p.project_code} — ${p.name?.en || p.name?.vi}` },
      });
    return { ok: true };
  }

  @Delete(":id/members/:userId")
  async removeMember(@Param() q: { id: string; userId: string }, @CurrentUser() user: AuthUser) {
    const p = await this.manageable(q.id, user);
    const target = oid(q.userId);
    if (p.lead_id.equals(target)) throw new BadRequestException("Không gỡ được trưởng dự án — đổi trưởng dự án trước");
    if (await this.tasks.exists({ project_id: p._id, assignee_id: target, status: { $in: ["todo", "doing", "review", "changes"] } })) throw new BadRequestException("Người này còn nhiệm vụ chưa xong — giao lại hoặc hủy nhiệm vụ trước");
    await this.members.deleteOne({ project_id: p._id, user_id: target });
    return { ok: true };
  }

  @Post(":id/files")
  @UseInterceptors(FileInterceptor("file", UPLOAD))
  async upload(@Param("id") id: string, @UploadedFile() file: Express.Multer.File | undefined, @CurrentUser() user: AuthUser) {
    const p = await this.manageable(id, user);
    if (!file) throw new BadRequestException("Chưa chọn tệp");
    if (p.attachments.length >= 20) throw new BadRequestException("Mỗi dự án tối đa 20 tệp đính kèm");
    FilesService.assertAllowed(file, "private_docs");
    const file_id = await this.files.upload("private_docs", file, { owner: user.id, kind: "project", project: String(p._id) });
    await this.projects.updateOne({ _id: p._id }, { $push: { attachments: { file_id, name: file.originalname.slice(0, 200) } } });
    return { ok: true, file_id };
  }

  @Delete(":id/files/:fileId")
  async removeFile(@Param() q: { id: string; fileId: string }, @CurrentUser() user: AuthUser) {
    const p = await this.manageable(q.id, user);
    if (!p.attachments.some((a) => a.file_id === q.fileId)) throw new NotFoundException("Không tìm thấy");
    await this.projects.updateOne({ _id: p._id }, { $pull: { attachments: { file_id: q.fileId } } });
    await this.files.remove("private_docs", q.fileId);
    return { ok: true };
  }
}

/** Dự án công khai cho trang web (UI05, UI06): chỉ dự án đặt "Công khai" và đã được phê duyệt. Không lộ ngân sách, tệp đính kèm, lời nhắn nội bộ */
@Controller("api/v1/projects")
export class PublicProjectsController {
  constructor(
    private readonly service: ProjectsService,
    @InjectModel(M.Project) private readonly projects: Model<Project>,
    @InjectModel(M.ProjectMember) private readonly members: Model<ProjectMember>,
    @InjectModel(M.Task) private readonly tasks: Model<Task>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
  ) {}

  private readonly visible = { kind: "project", visibility: "public", status: { $in: PROJECT_PUBLIC_STATUSES } };

  private async card(rows: Project[]) {
    const clubs = await this.clubs.find({ _id: { $in: rows.map((r) => r.club_id) } }, { name: 1, slug: 1 }).lean<Club[]>();
    const clubOf = new Map(clubs.map((c) => [String(c._id), { name: c.name, slug: c.slug }]));
    return rows.map((p) => ({ project_code: p.project_code, name: p.name, club: clubOf.get(String(p.club_id)) ?? null, goals: p.goals, start_date: p.start_date, end_date: p.end_date, status: p.status }));
  }

  @Get()
  async list(@Query() q: { club?: string; status?: string }) {
    const filter: Record<string, unknown> = { ...this.visible };
    if (q.club) {
      const club = await this.clubs.findOne({ slug: String(q.club) }, { _id: 1 }).lean();
      filter.club_id = club?._id ?? new Types.ObjectId();
    }
    if (q.status && (PROJECT_PUBLIC_STATUSES as readonly string[]).includes(q.status)) filter.status = q.status;
    return this.card(await this.projects.find(filter).sort({ start_date: -1 }).limit(200).lean<Project[]>());
  }

  @Get(":code")
  async one(@Param("code") code: string) {
    const p = await this.projects.findOne({ ...this.visible, project_code: String(code).toUpperCase() }).lean<Project>();
    if (!p) throw new NotFoundException("Không có dự án này");
    const [team, tasks, card] = await Promise.all([
      this.members.find({ project_id: p._id }).sort({ created_at: 1 }).lean<ProjectMember[]>(),
      this.tasks.find({ project_id: p._id, status: { $ne: "cancelled" } }, { status: 1 }).lean(),
      this.card([p]),
    ]);
    const nameOf = await this.service.names(team.map((t) => t.user_id));
    return {
      ...card[0], content: p.content, beneficiaries: p.beneficiaries, outputs: p.outputs, result: p.status === "completed" ? p.result : "",
      // chỉ họ tên — không email, số điện thoại, mã thành viên (SRS phần 7: bảo vệ học sinh)
      team: team.map((m) => ({ name: nameOf(m.user_id)?.name.includes("@") ? "" : (nameOf(m.user_id)?.name ?? ""), role: m.role })).filter((m) => m.name),
      // dự án đã nghiệm thu là xong 100% dù còn nhiệm vụ chưa đóng
      progress: p.status === "completed" ? 100 : tasks.length ? Math.round((tasks.filter((t) => t.status === "done").length / tasks.length) * 100) : 0,
    };
  }
}
