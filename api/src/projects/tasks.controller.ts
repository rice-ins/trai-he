import { BadRequestException, Body, Controller, ForbiddenException, Get, Headers, HttpCode, NotFoundException, Param, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { TASK_ACTIONS, TASK_STATUSES, taskActionsFor, taskDisplayStatus, taskSchema, todayVN, type TaskAction, type TaskStatus } from "@clb/shared/domain/project";
import { env } from "../env";
import { M, type Club, type Project, type ProjectMember, type Task, type TaskUpdate } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { FilesService } from "../files/files.service";
import { NotificationsService } from "../notify/notifications.service";
import { dmy, oid, parse } from "../common/util";
import { EventsService } from "../events/events.service";
import { LibraryService } from "../library/library.controller";
import { ProjectsService } from "./projects.service";
import { isOverdue } from "./projects.controller";

const OPEN: TaskStatus[] = ["todo", "doing", "review", "changes"];
const UPLOAD = { limits: { fileSize: 20 * 1024 * 1024 }, defParamCharset: "utf8" as const };

/** Nhiệm vụ (SRS 3.4C, UI19): người quản lý dự án giao việc và xác nhận; người thực hiện cập nhật tiến độ và gửi sản phẩm */
@Controller("api")
@UseGuards(AuthGuard)
export class TasksController {
  constructor(
    private readonly service: ProjectsService,
    private readonly files: FilesService,
    private readonly notify: NotificationsService,
    @InjectModel(M.Project) private readonly projects: Model<Project>,
    @InjectModel(M.ProjectMember) private readonly members: Model<ProjectMember>,
    @InjectModel(M.Task) private readonly tasks: Model<Task>,
    @InjectModel(M.TaskUpdate) private readonly updates: Model<TaskUpdate>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
  ) {}

  private async row(tasks: Task[]) {
    const projects = await this.projects.find({ _id: { $in: tasks.map((t) => t.project_id) } }, { name: 1, project_code: 1 }).lean<Project[]>();
    const projectOf = new Map(projects.map((p) => [String(p._id), { id: String(p._id), name: p.name, project_code: p.project_code }]));
    const nameOf = await this.service.names(tasks.flatMap((t) => [t.assignee_id, t.assigner_id]));
    return tasks.map((t) => ({
      id: String(t._id), title: t.title, project: projectOf.get(String(t.project_id)) ?? null, assignee: nameOf(t.assignee_id), assigner: nameOf(t.assigner_id),
      start_date: t.start_date, due_date: t.due_date, priority: t.priority, status: t.status, display_status: taskDisplayStatus(t), progress: t.progress, last_comment: t.last_comment,
    }));
  }

  /** Mọi nhiệm vụ trong các dự án mình quản lý (UI19) */
  @Get("tasks")
  async list(@Query() q: { project?: string; status?: string; overdue?: string }, @CurrentUser() user: AuthUser) {
    const uid = new Types.ObjectId(user.id);
    const scope = await this.service.scopeFilter(user);
    // thành viên thường không dùng danh sách này (có /api/me/tasks): chỉ lấy dự án mình là trưởng dự án hoặc thuộc CLB mình quản lý
    const mineAsMember = await this.members.distinct("project_id", { user_id: uid, role: "member" });
    const visible = await this.projects.find(scope, { _id: 1, lead_id: 1 }).lean();
    const ids = visible.filter((p) => !mineAsMember.some((m) => m.equals(p._id)) || p.lead_id.equals(uid)).map((p) => p._id);
    const filter: Record<string, unknown> = { project_id: q.project ? { $in: ids.filter((i) => String(i) === q.project) } : { $in: ids } };
    if (q.status === "overdue" || q.overdue) Object.assign(filter, { status: { $in: ["todo", "doing", "changes"] }, due_date: { $lt: todayVN(), $ne: "" } });
    else if (q.status) {
      if (!(TASK_STATUSES as readonly string[]).includes(q.status)) throw new BadRequestException("Trạng thái không hợp lệ");
      filter.status = q.status;
    }
    const rows = await this.tasks.find(filter).sort({ due_date: 1 }).limit(1000).lean<Task[]>();
    const projects = await this.projects.find({ _id: { $in: ids } }, { name: 1, project_code: 1 }).sort({ created_at: -1 }).lean<Project[]>();
    return { items: await this.row(rows), projects: projects.map((p) => ({ id: String(p._id), name: p.name?.vi ?? "", project_code: p.project_code })) };
  }

  @Post("projects/:id/tasks")
  async create(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    const { p, access } = await this.service.load(id, user);
    if (!access.actors.includes("lead") && !access.actors.includes("board")) throw new ForbiddenException("Bạn không có quyền làm việc này");
    if (p.status !== "approved" && p.status !== "running") throw new BadRequestException("Chỉ giao nhiệm vụ khi dự án đã được phê duyệt");
    const d = parse(taskSchema, body);
    const assignee = new Types.ObjectId(d.assignee_id);
    if (!(await this.members.exists({ project_id: p._id, user_id: assignee }))) throw new BadRequestException("Người thực hiện phải là thành viên dự án");
    const t = await this.tasks.create({ ...d, project_id: p._id, club_id: p.club_id, assignee_id: assignee, assigner_id: new Types.ObjectId(user.id) });
    await this.updates.create({ task_id: t._id, user_id: new Types.ObjectId(user.id), action: "create", new_status: "todo" });
    if (!assignee.equals(new Types.ObjectId(user.id)))
      await this.notify.send([assignee], {
        type: "task.assign", link: "/tai-khoan/nhiem-vu",
        title: { vi: "Bạn được giao một nhiệm vụ", en: "You have a new task" },
        body: { vi: `${d.title} — ${p.name?.vi}\nHạn hoàn thành: ${dmy(d.due_date)}`, en: `${d.title} — ${p.name?.en || p.name?.vi}\nDue: ${d.due_date}` },
      });
    return { ok: true, id: String(t._id) };
  }

  @Get("tasks/:id")
  async one(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const { t, p, actors } = await this.service.loadTask(id, user);
    const log = await this.updates.find({ task_id: t._id }).sort({ created_at: -1 }).limit(200).lean<TaskUpdate[]>();
    const nameOf = await this.service.names([t.assignee_id, t.assigner_id, ...log.map((l) => l.user_id)]);
    const files = (list: { file_id: string; name?: string | null }[]) => list.map((a) => ({ file_id: a.file_id, name: a.name ?? "", url: this.files.signDocLink(a.file_id) }));
    return {
      id: String(t._id), title: t.title, description: t.description, project: { id: String(p._id), name: p.name, project_code: p.project_code, status: p.status },
      assignee: nameOf(t.assignee_id), assigner: nameOf(t.assigner_id), start_date: t.start_date, due_date: t.due_date, priority: t.priority,
      status: t.status, display_status: taskDisplayStatus(t), progress: t.progress, result: t.result, last_comment: t.last_comment,
      attachments: files(t.attachments), result_files: files(t.result_files),
      updates: log.map((l) => ({ id: String(l._id), at: l.created_at, by: nameOf(l.user_id)?.name ?? "", action: l.action, note: l.note, progress: l.progress, new_status: l.new_status })),
      actions: taskActionsFor(t.status as TaskStatus, actors),
      can: { edit: actors.includes("reviewer") && t.status !== "done" && t.status !== "cancelled", update: actors.includes("assignee") && OPEN.includes(t.status) && t.status !== "review" },
    };
  }

  /** Sửa nội dung nhiệm vụ / giao lại cho người khác — người kiểm tra */
  @Patch("tasks/:id")
  async update(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    const { t, actors } = await this.service.loadTask(id, user);
    if (!actors.includes("reviewer")) throw new ForbiddenException("Bạn không có quyền làm việc này");
    if (t.status === "done" || t.status === "cancelled") throw new BadRequestException("Nhiệm vụ đã đóng");
    const d = parse(taskSchema, body);
    const assignee = new Types.ObjectId(d.assignee_id);
    if (!(await this.members.exists({ project_id: t.project_id, user_id: assignee }))) throw new BadRequestException("Người thực hiện phải là thành viên dự án");
    await this.tasks.updateOne({ _id: t._id }, { $set: { ...d, assignee_id: assignee, reminded_on: "" } });
    if (!assignee.equals(t.assignee_id))
      await this.notify.send([assignee], { type: "task.assign", link: "/tai-khoan/nhiem-vu", title: { vi: "Bạn được giao một nhiệm vụ", en: "You have a new task" }, body: { vi: `${d.title}\nHạn hoàn thành: ${dmy(d.due_date)}`, en: `${d.title}\nDue: ${d.due_date}` } });
    return { ok: true };
  }

  @Post("tasks/:id/transition")
  @HttpCode(200)
  async transition(@Param("id") id: string, @Body() body: { action?: string; comment?: string }, @CurrentUser() user: AuthUser) {
    const action = String(body?.action) as TaskAction;
    if (!TASK_ACTIONS.includes(action)) throw new BadRequestException("Thao tác không hợp lệ");
    const t = await this.service.taskTransition(id, action, user, body?.comment ?? "");
    return { ok: true, status: t.status };
  }

  /** Người thực hiện cập nhật tiến độ (ghi chú + % hoàn thành) */
  @Post("tasks/:id/updates")
  async progress(@Param("id") id: string, @Body() body: { note?: string; progress?: number }, @CurrentUser() user: AuthUser) {
    const { t, actors } = await this.service.loadTask(id, user);
    if (!actors.includes("assignee")) throw new ForbiddenException("Chỉ người thực hiện cập nhật tiến độ");
    if (t.status === "done" || t.status === "cancelled" || t.status === "review") throw new BadRequestException("Nhiệm vụ không còn ở trạng thái cập nhật được");
    const note = String(body?.note ?? "").trim().slice(0, 2000);
    const progress = Math.round(Number(body?.progress));
    if (!note || !(progress >= 0 && progress <= 100)) throw new BadRequestException("Cần ghi nội dung cập nhật và % hoàn thành (0–100)");
    // có cập nhật tiến độ là đã bắt đầu làm
    await this.tasks.updateOne({ _id: t._id }, { $set: { progress, ...(t.status === "todo" && { status: "doing" }) } });
    await this.updates.create({ task_id: t._id, user_id: new Types.ObjectId(user.id), action: "progress", note, progress, previous_status: t.status, new_status: t.status === "todo" ? "doing" : t.status });
    return { ok: true };
  }

  /** Tệp của nhiệm vụ: người thực hiện tải sản phẩm, người kiểm tra tải tài liệu hướng dẫn */
  @Post("tasks/:id/files")
  @UseInterceptors(FileInterceptor("file", UPLOAD))
  async upload(@Param("id") id: string, @UploadedFile() file: Express.Multer.File | undefined, @CurrentUser() user: AuthUser) {
    const { t, actors } = await this.service.loadTask(id, user);
    if (!actors.length) throw new ForbiddenException("Bạn không có quyền làm việc này");
    if (t.status === "done" || t.status === "cancelled") throw new BadRequestException("Nhiệm vụ đã đóng");
    if (!file) throw new BadRequestException("Chưa chọn tệp");
    const field = actors.includes("assignee") ? "result_files" : "attachments";
    if (t[field].length >= 10) throw new BadRequestException("Tối đa 10 tệp");
    FilesService.assertAllowed(file, "private_docs");
    const file_id = await this.files.upload("private_docs", file, { owner: user.id, kind: "task", task: String(t._id) });
    await this.tasks.updateOne({ _id: t._id }, { $push: { [field]: { file_id, name: file.originalname.slice(0, 200) } } });
    return { ok: true, file_id };
  }

  // ---------------------------------------------------------------- khu thành viên
  /** Dự án mình tham gia */
  @Get("me/projects")
  async myProjects(@CurrentUser() user: AuthUser) {
    const uid = new Types.ObjectId(user.id);
    const mine = await this.members.find({ user_id: uid }).lean<ProjectMember[]>();
    const rows = await this.projects.find({ _id: { $in: mine.map((m) => m.project_id) }, status: { $nin: ["draft", "cancelled", "rejected"] } }).sort({ start_date: -1 }).lean<Project[]>();
    const [clubs, nameOf, tasks] = await Promise.all([
      this.clubs.find({ _id: { $in: rows.map((r) => r.club_id) } }, { name: 1 }).lean<Club[]>(),
      this.service.names(rows.map((r) => r.lead_id)),
      this.tasks.find({ project_id: { $in: rows.map((r) => r._id) }, assignee_id: uid, status: { $ne: "cancelled" } }, { project_id: 1, status: 1 }).lean(),
    ]);
    const clubOf = new Map(clubs.map((c) => [String(c._id), c.name]));
    return rows.map((p) => {
      const own = tasks.filter((t) => t.project_id.equals(p._id));
      return {
        id: String(p._id), project_code: p.project_code, name: p.name, club: clubOf.get(String(p.club_id)) ?? null, lead: nameOf(p.lead_id)?.name ?? "", start_date: p.start_date, end_date: p.end_date,
        status: p.status, overdue: isOverdue(p), goals: p.goals, role: mine.find((m) => m.project_id.equals(p._id))?.role ?? "member", my_tasks: own.length, my_done: own.filter((t) => t.status === "done").length,
        public: p.visibility === "public",
      };
    });
  }

  /** Nhiệm vụ của mình */
  @Get("me/tasks")
  async myTasks(@Query("all") all: string, @CurrentUser() user: AuthUser) {
    const rows = await this.tasks.find({ assignee_id: new Types.ObjectId(user.id), ...(all ? {} : { status: { $in: OPEN } }) }).sort({ due_date: 1 }).limit(300).lean<Task[]>();
    return this.row(rows);
  }
}

/**
 * Lời gọi định kỳ (backend không tự hẹn giờ): dịch vụ bên ngoài gọi mỗi ngày kèm khoá bí mật.
 * Nhắc nhiệm vụ còn ≤ 2 ngày là tới hạn hoặc đã quá hạn (mỗi ngày 1 lần), sự kiện sắp diễn ra (1 lần), sách mượn sắp / quá hạn trả.
 */
@Controller("api/cron")
export class CronController {
  constructor(
    private readonly notify: NotificationsService,
    private readonly events: EventsService,
    private readonly library: LibraryService,
    @InjectModel(M.Task) private readonly tasks: Model<Task>,
  ) {}

  @Post("reminders")
  @HttpCode(200)
  async reminders(@Headers("x-cron-secret") secret: string) {
    if (!env.cronSecret || secret !== env.cronSecret) throw new NotFoundException("Không tìm thấy");
    const today = todayVN();
    const soon = todayVN(new Date(Date.now() + 2 * 86400_000));
    const rows = await this.tasks.find({ status: { $in: ["todo", "doing", "changes"] }, due_date: { $lte: soon, $ne: "" }, reminded_on: { $ne: today } }).limit(2000).lean<Task[]>();
    for (const t of rows) {
      const late = t.due_date < today;
      await this.notify.send([t.assignee_id], {
        type: late ? "task.overdue" : "task.due_soon", link: "/tai-khoan/nhiem-vu",
        title: late ? { vi: "Nhiệm vụ đã quá hạn", en: "A task is overdue" } : { vi: "Nhiệm vụ sắp đến hạn", en: "A task is due soon" },
        body: { vi: `${t.title}\nHạn hoàn thành: ${dmy(t.due_date)}`, en: `${t.title}\nDue: ${t.due_date}` },
      });
      await this.tasks.updateOne({ _id: t._id }, { reminded_on: today });
    }
    const [events, loans] = [await this.events.remind(), await this.library.remind()];
    return { ok: true, reminded: rows.length, events, loans };
  }
}
