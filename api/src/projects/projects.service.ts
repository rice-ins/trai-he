import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import {
  PROJECT_ACTION_LABELS, PROJECT_KIND_LABELS, PROJECT_LABELS, projectMove, taskMove,
  type ProjectAction, type ProjectActor, type ProjectStatus, type TaskAction, type TaskActor, type TaskStatus,
} from "@clb/shared/domain/project";
import { M, type ApprovalRecord, type MemberProfile, type Project, type ProjectMember, type Task, type TaskUpdate, type User } from "../db/schemas";
import { RolesService } from "../access/roles.service";
import { AuditService } from "../audit/audit.service";
import { NotificationsService } from "../notify/notifications.service";
import type { AuthUser } from "../auth/auth.service";

const REASON = { role: "Bạn không có quyền làm việc này", state: "Đã được xử lý hoặc không còn ở trạng thái này", comment: "Cần ghi nội dung / lý do" } as const;
const has = (ids: Types.ObjectId[], id: Types.ObjectId | null | undefined) => !!id && ids.some((x) => x.equals(id));
const uniq = (ids: (Types.ObjectId | null | undefined)[]) => [...new Map(ids.filter(Boolean).map((i) => [String(i), i!])).values()];

export type ProjectAccess = {
  /** vai của người gọi với dự án này (có thể nhiều vai) */
  actors: ProjectActor[];
  /** xem được nội dung nội bộ */
  view: boolean;
  /** là thành viên dự án */
  member: boolean;
};

/**
 * Nơi DUY NHẤT quyết định ai thấy / làm được gì với dự án và nhiệm vụ, và nơi duy nhất đổi trạng thái của chúng.
 * Mỗi lần đổi: kiểm tra luật (shared/domain/project.ts) → ghi có điều kiện trạng thái cũ → lịch sử → thông báo → nhật ký.
 */
@Injectable()
export class ProjectsService {
  constructor(
    private readonly roles: RolesService,
    private readonly audit: AuditService,
    private readonly notify: NotificationsService,
    @InjectModel(M.Project) private readonly projects: Model<Project>,
    @InjectModel(M.ProjectMember) private readonly members: Model<ProjectMember>,
    @InjectModel(M.Task) private readonly tasks: Model<Task>,
    @InjectModel(M.TaskUpdate) private readonly updates: Model<TaskUpdate>,
    @InjectModel(M.ApprovalRecord) private readonly records: Model<ApprovalRecord>,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
    @InjectModel(M.User) private readonly users: Model<User & { _id: Types.ObjectId }>,
  ) {}

  /** Tên hiển thị của nhiều người: họ tên trong hồ sơ, chưa có hồ sơ thì dùng email */
  async names(ids: (Types.ObjectId | null | undefined)[]) {
    const list = uniq(ids);
    const [ps, us] = await Promise.all([
      this.profiles.find({ user_id: { $in: list } }, { user_id: 1, full_name: 1, member_code: 1 }).lean(),
      this.users.find({ _id: { $in: list } }, { email: 1 }).lean(),
    ]);
    const map = new Map<string, { id: string; name: string; code: string }>();
    for (const u of us) map.set(String(u._id), { id: String(u._id), name: u.email, code: "" });
    for (const p of ps) map.set(String(p.user_id), { id: String(p.user_id), name: p.full_name, code: p.member_code ?? "" });
    return (id: Types.ObjectId | null | undefined) => (id ? (map.get(String(id)) ?? { id: String(id), name: "", code: "" }) : null);
  }

  async access(user: AuthUser, p: Pick<Project, "_id" | "club_id" | "partner_club_ids" | "lead_id" | "advisor_id" | "riva_status">): Promise<ProjectAccess> {
    const uid = new Types.ObjectId(user.id);
    const [r, member] = await Promise.all([this.roles.of(user.id), this.members.exists({ project_id: p._id, user_id: uid })]);
    const actors: ProjectActor[] = [];
    if (r.board) actors.push("board");
    if (has(r.managed, p.club_id) || p.lead_id.equals(uid)) actors.push("lead");
    // RIVA chỉ thấy và xử lý dự án đã được chuyển sang RIVA (SRS 2.2)
    const riva = r.riva && p.riva_status !== "none";
    if (riva) actors.push("riva");
    const advisor = (p.advisor_id?.equals(uid) ?? false) || has(r.advised, p.club_id);
    const partner = p.partner_club_ids.some((c) => has(r.managed, c));
    return { actors, view: actors.length > 0 || !!member || advisor || partner, member: !!member };
  }

  /** Dự án + quyền; không được xem → 404 (không lộ là có tồn tại) */
  async load(id: string, user: AuthUser) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException("Không tìm thấy");
    const p = await this.projects.findById(id).lean<Project>();
    if (!p) throw new NotFoundException("Không tìm thấy");
    const access = await this.access(user, p);
    if (!access.view) throw new NotFoundException("Không tìm thấy");
    return { p, access };
  }

  /** Bộ lọc Mongo cho "các dự án người này được xem" */
  async scopeFilter(user: AuthUser): Promise<Record<string, unknown>> {
    const uid = new Types.ObjectId(user.id);
    const r = await this.roles.of(user.id);
    if (r.board) return {};
    const mine = await this.members.distinct("project_id", { user_id: uid });
    const clubs = [...r.managed, ...r.advised];
    return {
      $or: [
        { _id: { $in: mine } }, { lead_id: uid }, { advisor_id: uid },
        ...(clubs.length ? [{ club_id: { $in: clubs } }, { partner_club_ids: { $in: r.managed } }] : []),
        ...(r.riva ? [{ riva_status: { $ne: "none" } }] : []),
      ],
    };
  }

  /** Người phía CLB cần biết kết quả: trưởng dự án, chủ nhiệm / phó chủ nhiệm CLB chủ trì, người tạo */
  private async leadSide(p: Project) {
    return uniq([p.lead_id, p.created_by, ...(await this.roles.managersOf(p.club_id))]);
  }

  async transition(id: string, action: ProjectAction, user: AuthUser, comment: string) {
    const { p, access } = await this.load(id, user);
    const from = p.status as ProjectStatus;
    comment = String(comment ?? "").trim().slice(0, 5000);
    const move = projectMove(from, action, access.actors, !!p.needs_riva_review, comment);
    if (!move.ok) {
      if (move.reason === "role") throw new ForbiddenException(REASON.role);
      throw new BadRequestException(REASON[move.reason]);
    }
    const set: Record<string, unknown> = { status: move.to };
    if (move.riva) set.riva_status = move.riva;
    if (action === "report") set.result = comment;
    else if (action.startsWith("riva_")) set.riva_comment = comment;
    if (action !== "report" && action !== "submit" && action !== "start") set.last_comment = comment;
    if (move.to === "completed") set.completed_at = new Date();
    const updated = await this.projects.findOneAndUpdate({ _id: p._id, status: from }, { $set: set }, { new: true }).lean<Project>();
    if (!updated) throw new BadRequestException(REASON.state);

    const actor = new Types.ObjectId(user.id);
    await this.records.create({ subject_type: "project", subject_id: p._id, user_id: p.lead_id, club_id: p.club_id, actor_id: actor, action, previous_status: from, new_status: move.to, comment });
    const vi = p.name?.vi ?? "";
    const en = p.name?.en || vi;
    const kind = PROJECT_KIND_LABELS[p.kind as keyof typeof PROJECT_KIND_LABELS] ?? PROJECT_KIND_LABELS.project;
    const link = `/admin/du-an/${p._id}`;
    const note = comment && action !== "report" ? { vi: `\nNội dung: ${comment}`, en: `\nNote: ${comment}` } : { vi: "", en: "" };
    const tell = (to: Types.ObjectId[], type: string, tv: string, te: string) =>
      this.notify.send(to.filter((x) => !x.equals(actor)), {
        type, link,
        title: { vi: `${kind.vi}: ${tv}`, en: `${kind.en}: ${te}` },
        body: { vi: `${p.project_code} — ${vi}${note.vi}`, en: `${p.project_code} — ${en}${note.en}` },
      });
    const side = await this.leadSide(updated);
    const board = () => this.roles.usersWithGlobal(["super_admin", "board"]);
    if (action === "submit") await tell(await board(), "project.submit", "có đề xuất chờ xem xét", "a proposal awaits review");
    else if (action === "board_approve" && move.to === "riva_review") {
      // TC09: chuyển đúng nhóm quyền RIVA
      await tell(await this.roles.usersWithGlobal(["riva_rep"]), "project.riva_request", "cần RIVA xem xét", "RIVA review requested");
      await tell(side, "project.riva_sent", "đã gửi RIVA xem xét", "sent to RIVA for review");
    } else if (action === "board_approve") await tell(side, "project.approved", "đã được phê duyệt", "approved");
    else if (action.startsWith("riva_")) {
      const label = PROJECT_ACTION_LABELS[action];
      await tell(uniq([...side, ...(await board())]), `project.${action}`, label.vi, label.en);
    } else if (action === "report") await tell(await board(), "project.report", "đã nộp báo cáo, chờ nghiệm thu", "final report submitted");
    else if (action !== "start") {
      const label = PROJECT_LABELS[move.to];
      const team = action === "accept" ? await this.members.distinct("user_id", { project_id: p._id }) : [];
      await tell(uniq([...side, ...team]), `project.${action}`, label.vi.toLowerCase(), label.en.toLowerCase());
    }
    await this.audit.write({ actor: user, action: `project.${action}`, targetType: "project", targetId: p._id, detail: `${p.project_code}: ${from} → ${move.to}${comment ? ` — ${comment}` : ""}` });
    return updated;
  }

  // ---------------------------------------------------------------- nhiệm vụ
  /** Vai của người gọi với 1 nhiệm vụ. Người kiểm tra: người giao việc, trưởng dự án, người quản lý dự án (SRS 3.4C) */
  async taskActors(user: AuthUser, t: Task, access: ProjectAccess): Promise<TaskActor[]> {
    const uid = new Types.ObjectId(user.id);
    const actors: TaskActor[] = [];
    if (t.assignee_id.equals(uid)) actors.push("assignee");
    if (t.assigner_id.equals(uid) || access.actors.includes("lead") || access.actors.includes("board")) actors.push("reviewer");
    return actors;
  }

  async loadTask(id: string, user: AuthUser) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException("Không tìm thấy");
    const t = await this.tasks.findById(id).lean<Task>();
    if (!t) throw new NotFoundException("Không tìm thấy");
    const p = await this.projects.findById(t.project_id).lean<Project>();
    if (!p) throw new NotFoundException("Không tìm thấy");
    const access = await this.access(user, p);
    const actors = await this.taskActors(user, t, access);
    // thành viên dự án khác không xem được nhiệm vụ của người khác qua đường này; người xem dự án (cố vấn, RIVA) thì xem được
    if (!actors.length && !access.view) throw new NotFoundException("Không tìm thấy");
    return { t, p, access, actors };
  }

  async taskTransition(id: string, action: TaskAction, user: AuthUser, comment: string) {
    const { t, p, actors } = await this.loadTask(id, user);
    const from = t.status as TaskStatus;
    comment = String(comment ?? "").trim().slice(0, 5000);
    const move = taskMove(from, action, actors, comment);
    if (!move.ok) {
      if (move.reason === "role") throw new ForbiddenException(REASON.role);
      throw new BadRequestException(move.reason === "comment" && action === "submit" ? "Cần ghi kết quả đầu ra trước khi gửi" : REASON[move.reason]);
    }
    const set: Record<string, unknown> = { status: move.to };
    if (action === "submit") Object.assign(set, { result: comment, progress: 100 });
    else if (action !== "start") set.last_comment = comment;
    if (move.to === "done") Object.assign(set, { done_at: new Date(), progress: 100 });
    if (action === "reopen") Object.assign(set, { done_at: null, progress: 0 });
    const updated = await this.tasks.findOneAndUpdate({ _id: t._id, status: from }, { $set: set }, { new: true }).lean<Task>();
    if (!updated) throw new BadRequestException(REASON.state);
    const actor = new Types.ObjectId(user.id);
    await this.updates.create({ task_id: t._id, user_id: actor, action, note: comment, previous_status: from, new_status: move.to });

    const body = { vi: `${t.title} — ${p.name?.vi ?? ""}${comment ? `\n${comment}` : ""}`, en: `${t.title} — ${p.name?.en || p.name?.vi || ""}${comment ? `\n${comment}` : ""}` };
    if (action === "submit")
      await this.notify.send(uniq([t.assigner_id, p.lead_id]).filter((x) => !x.equals(actor)), { type: "task.submit", title: { vi: "Có sản phẩm nhiệm vụ chờ kiểm tra", en: "Task work awaiting review" }, body, link: `/admin/du-an/${p._id}` });
    else if (action !== "start" && !t.assignee_id.equals(actor)) {
      const titles: Partial<Record<TaskAction, { vi: string; en: string }>> = {
        approve: { vi: "Nhiệm vụ đã được xác nhận hoàn thành", en: "Your task was confirmed as done" },
        request_changes: { vi: "Nhiệm vụ cần chỉnh sửa", en: "Changes requested on your task" },
        cancel: { vi: "Nhiệm vụ đã bị hủy", en: "Your task was cancelled" },
        reopen: { vi: "Nhiệm vụ được mở lại", en: "Your task was reopened" },
      };
      await this.notify.send([t.assignee_id], { type: `task.${action}`, title: titles[action]!, body, link: "/tai-khoan/nhiem-vu" });
    }
    return updated;
  }
}
