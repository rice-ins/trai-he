import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { PORTFOLIO_ACTION_LABELS, portfolioMove, type PortfolioAction, type PortfolioStatus } from "@clb/shared/domain/portfolio";
import { M, type ApprovalRecord, type Club, type ClubEvent, type EventRegistration, type PortfolioItem, type Project, type ProjectMember } from "../db/schemas";
import { RolesService } from "../access/roles.service";
import { AuditService } from "../audit/audit.service";
import { NotificationsService } from "../notify/notifications.service";
import type { AuthUser } from "../auth/auth.service";

const day = (d: Date | null | undefined) => (d ? new Date(new Date(d).getTime() + 7 * 3600_000).toISOString().slice(0, 10) : "");
const REASON = {
  role: ["Bạn không có quyền làm việc này", "role"], state: ["Nội dung không còn ở trạng thái này", "state"], comment: ["Cần ghi lý do / nội dung cần bổ sung", "comment"],
  evidence: ["Cần ít nhất 1 minh chứng trước khi gửi xác nhận", "evidence"],
} as const;

/** Nơi DUY NHẤT đổi trạng thái hồ sơ năng lực và tạo nội dung tự động từ dự án, sự kiện */
@Injectable()
export class PortfolioService {
  constructor(
    private readonly roles: RolesService,
    private readonly audit: AuditService,
    private readonly notify: NotificationsService,
    @InjectModel(M.PortfolioItem) readonly items: Model<PortfolioItem>,
    @InjectModel(M.ApprovalRecord) private readonly records: Model<ApprovalRecord>,
    @InjectModel(M.Project) private readonly projects: Model<Project>,
    @InjectModel(M.ProjectMember) private readonly projectMembers: Model<ProjectMember>,
    @InjectModel(M.EventRegistration) private readonly regs: Model<EventRegistration>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
  ) {}

  /**
   * Quyền của người gọi với 1 nội dung:
   * - reviewer: Ban điều hành, chủ nhiệm / phó chủ nhiệm CLB xác nhận nội dung đó. Không bao giờ là chính chủ hồ sơ.
   * - commenter: cố vấn CLB, trưởng dự án liên quan — xem và nhận xét, không quyết định.
   */
  async access(user: AuthUser, i: PortfolioItem) {
    const uid = new Types.ObjectId(user.id);
    if (i.user_id.equals(uid)) return { owner: true, reviewer: false, commenter: false };
    // nội dung chưa gửi (nháp, tự khai…) là chuyện riêng của chủ hồ sơ, người khác chưa thấy
    if (["draft", "self_declared"].includes(i.status)) return { owner: false, reviewer: false, commenter: false };
    const r = await this.roles.of(user.id);
    const inClub = (list: Types.ObjectId[]) => !!i.club_id && list.some((c) => c.equals(i.club_id!));
    const reviewer = r.board || inClub(r.managed);
    const commenter = reviewer || inClub(r.advised) || (!!i.project_id && !!(await this.projects.exists({ _id: i.project_id, lead_id: uid })));
    return { owner: false, reviewer, commenter };
  }

  async load(id: string, user: AuthUser) {
    const i = Types.ObjectId.isValid(id) ? await this.items.findById(id).lean<PortfolioItem>() : null;
    if (!i) throw new NotFoundException("Không tìm thấy");
    const access = await this.access(user, i);
    if (!access.owner && !access.commenter) throw new NotFoundException("Không tìm thấy");
    return { i, access };
  }

  /** Bộ lọc các nội dung mình được kiểm tra / nhận xét (không gồm của chính mình) */
  async scopeFilter(user: AuthUser): Promise<Record<string, unknown> | null> {
    const uid = new Types.ObjectId(user.id);
    const r = await this.roles.of(user.id);
    const base = { user_id: { $ne: uid }, status: { $nin: ["draft", "self_declared"] } };
    if (r.board) return base;
    const led = await this.projects.distinct("_id", { lead_id: uid });
    const clubs = [...r.managed, ...r.advised];
    if (!clubs.length && !led.length) return null;
    return { ...base, $or: [{ club_id: { $in: clubs } }, { project_id: { $in: led } }] };
  }

  async transition(id: string, action: PortfolioAction, user: AuthUser, comment: string) {
    const { i, access } = await this.load(id, user);
    const from = i.status as PortfolioStatus;
    comment = String(comment ?? "").trim().slice(0, 2000);
    const actor = access.owner ? "owner" : "reviewer";
    const refuse = (k: keyof typeof REASON) => new BadRequestException({ message: REASON[k][0], code: REASON[k][1] });
    if (!access.owner && !access.reviewer) throw new ForbiddenException(REASON.role[0]);
    // nội dung do hệ thống tạo từ dự án / sự kiện: lịch sử có sẵn là minh chứng, không rút về để sửa
    if (i.source && action === "withdraw") throw refuse("state");
    const move = portfolioMove(from, action, actor, i.evidence.length, comment);
    if (!move.ok) {
      if (move.reason === "role") throw new ForbiddenException({ message: REASON.role[0], code: "role" });
      throw refuse(move.reason);
    }
    if (action === "submit" && !i.club_id) throw new BadRequestException({ message: "Chọn câu lạc bộ xác nhận nội dung này", code: "club" });
    const uid = new Types.ObjectId(user.id);
    const now = new Date();
    const updated = await this.items
      .findOneAndUpdate(
        // số minh chứng cũng nằm trong điều kiện: không gỡ hết minh chứng đúng lúc đang gửi / đang duyệt
        { _id: i._id, status: from, ...((action === "submit" || action === "verify") && { "evidence.0": { $exists: true } }) },
        {
          $set: {
            status: move.to,
            ...(actor === "reviewer" && { last_comment: comment }),
            ...(action === "submit" && { submitted_at: now }),
            ...(move.to === "verified" ? { verified_by: uid, verified_at: now } : { verified_by: null, verified_at: null }),
            ...((move.to === "rejected" || move.to === "revision") && { visibility: "private" }),
          },
        },
        { new: true },
      )
      .lean<PortfolioItem>();
    if (!updated) throw refuse("state");
    await this.records.create({ subject_type: "portfolio_item", subject_id: i._id, user_id: i.user_id, club_id: i.club_id, actor_id: uid, action, previous_status: from, new_status: move.to, comment });
    if (action === "submit")
      await this.notify.send((await this.roles.approversOf(i.club_id!)).filter((x) => !x.equals(uid)), { type: "portfolio.submit", email: false, title: { vi: "Có nội dung hồ sơ chờ xác nhận", en: "Portfolio item awaiting verification" }, body: { vi: i.title, en: i.title }, link: `/admin/minh-chung/${i._id}` });
    else if (action === "verify" || action === "revise" || action === "reject") {
      const l = PORTFOLIO_ACTION_LABELS[action];
      const T = { verify: { vi: "Nội dung hồ sơ đã được xác nhận", en: "Your portfolio item was verified" }, revise: { vi: "Nội dung hồ sơ cần bổ sung", en: "Your portfolio item needs changes" }, reject: { vi: "Nội dung hồ sơ không được xác nhận", en: "Your portfolio item was not verified" } }[action];
      await this.notify.send([i.user_id], { type: `portfolio.${action}`, title: T, body: { vi: `${i.title}${comment ? `\n${l.vi}: ${comment}` : ""}`, en: `${i.title}${comment ? `\n${l.en}: ${comment}` : ""}` }, link: "/tai-khoan/ho-so-nang-luc" });
    }
    await this.audit.write({ actor: user, action: `portfolio.${action}`, targetType: "portfolio_item", targetId: i._id, detail: `${i.title}: ${from} → ${move.to}${comment ? ` — ${comment}` : ""}` });
    return updated;
  }

  /** Dự án được nghiệm thu → mỗi thành viên có 1 mục đã xác nhận (SRS 5.2: lưu kết quả vào hồ sơ). Chạy lại không tạo trùng */
  async fromProject(p: Project, actorId: Types.ObjectId) {
    if (p.kind !== "project") return;
    const [team, club] = await Promise.all([this.projectMembers.find({ project_id: p._id }).lean<ProjectMember[]>(), this.clubs.findById(p.club_id, { portfolio_category: 1 }).lean<Club>()]);
    const now = new Date();
    await this.upsertAll(
      team.map((m) => ({
        key: { user_id: m.user_id, source: "project" as const, project_id: p._id },
        set: { category: m.role === "lead" ? "leadership" : (club?.portfolio_category ?? "events"), title: p.name?.vi ?? "", role: m.role === "lead" ? "Trưởng dự án" : "Thành viên dự án", description: p.result ?? "", start_date: p.start_date, end_date: day(p.completed_at ?? now), club_id: p.club_id, status: "verified", verified_by: actorId, verified_at: now },
      })),
    );
  }

  /** Sự kiện kết thúc → người đã điểm danh có mục đã xác nhận (SRS 5.4). Bỏ điểm danh sau đó thì mục cũng mất */
  async fromEvent(e: ClubEvent, actorId: Types.ObjectId) {
    const regs = await this.regs.find({ event_id: e._id, user_id: { $ne: null } }).lean<EventRegistration[]>();
    const present = regs.filter((r) => r.status === "confirmed" && r.attended_at);
    const now = new Date();
    await this.items.deleteMany({ source: "event", event_id: e._id, user_id: { $nin: present.map((r) => r.user_id!) } });
    await this.upsertAll(
      present.map((r) => ({
        key: { user_id: r.user_id!, source: "event" as const, event_id: e._id },
        set: { category: "events", title: e.name?.vi ?? "", role: "Người tham dự", start_date: day(e.starts_at), end_date: day(e.ends_at), club_id: e.club_id, status: "verified", verified_by: actorId, verified_at: now },
      })),
    );
  }

  private async upsertAll(rows: { key: Record<string, unknown>; set: Record<string, unknown> }[]) {
    if (!rows.length) return;
    const now = new Date();
    await this.items.bulkWrite(rows.map((r) => ({ updateOne: { filter: r.key, update: { $set: { ...r.set, updated_at: now }, $setOnInsert: { visibility: "private", evidence: [], created_at: now } }, upsert: true } })) as Parameters<typeof this.items.bulkWrite>[0], { ordered: false });
  }
}
