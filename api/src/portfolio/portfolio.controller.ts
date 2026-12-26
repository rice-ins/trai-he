import crypto from "node:crypto";
import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, NotFoundException, Param, Post, Put, Query, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import {
  MAX_EVIDENCE, PORTFOLIO_ACTIONS, PORTFOLIO_EDITABLE, PORTFOLIO_SHAREABLE, PORTFOLIO_STATUSES, portfolioActionsFor, portfolioSchema,
  type PortfolioAction, type PortfolioInput, type PortfolioStatus,
} from "@clb/shared/domain/portfolio";
import { M, type ApprovalRecord, type ClubEvent, type ClubMembership, type EventRegistration, type MemberProfile, type PortfolioItem, type Project, type ProjectMember } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { FilesService } from "../files/files.service";
import { PeopleService } from "../common/people.service";
import { NotificationsService } from "../notify/notifications.service";
import { escapeRegex, oid } from "../common/util";
import { PortfolioService } from "./portfolio.service";

const OWNER_ACTIONS: PortfolioAction[] = ["declare", "submit", "withdraw"];
const refuse = (message: string, code: string) => new BadRequestException({ message, code });

/** Hồ sơ năng lực của chính người đang đăng nhập (UI14) */
@Controller("api/me/portfolio")
@UseGuards(AuthGuard)
export class MyPortfolioController {
  constructor(
    private readonly service: PortfolioService,
    private readonly people: PeopleService,
    private readonly files: FilesService,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
    @InjectModel(M.Project) private readonly projects: Model<Project>,
    @InjectModel(M.ProjectMember) private readonly projectMembers: Model<ProjectMember>,
    @InjectModel(M.Event) private readonly events: Model<ClubEvent>,
    @InjectModel(M.EventRegistration) private readonly regs: Model<EventRegistration>,
  ) {}

  private async profile(user: AuthUser) {
    const p = await this.profiles.findOne({ user_id: oid(user.id), member_code: { $type: "string" } }).lean<MemberProfile>();
    if (!p) throw new ForbiddenException({ message: "Chỉ thành viên có hồ sơ năng lực", code: "members" });
    return p;
  }

  /** Mục của chính mình; của người khác → 404 (TC04) */
  private async own(id: string, user: AuthUser) {
    const i = await this.service.items.findOne({ _id: oid(id), user_id: oid(user.id) }).lean<PortfolioItem>();
    if (!i) throw new NotFoundException("Không tìm thấy");
    return i;
  }

  private async editable(id: string, user: AuthUser) {
    const i = await this.own(id, user);
    if (i.source || !PORTFOLIO_EDITABLE.includes(i.status as PortfolioStatus)) throw refuse("Nội dung đã gửi hoặc đã xác nhận: rút về trước khi sửa", "locked");
    return i;
  }

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const p = await this.profile(user);
    const uid = oid(user.id);
    const [items, clubIds, projectIds, eventIds] = await Promise.all([
      this.service.items.find({ user_id: uid }).sort({ created_at: -1 }).lean<PortfolioItem[]>(),
      this.memberships.distinct("club_id", { user_id: uid, status: "active" }),
      this.projectMembers.distinct("project_id", { user_id: uid }),
      this.regs.distinct("event_id", { user_id: uid, attended_at: { $ne: null } }),
    ]);
    const [clubOf, nameOf, projects, events] = await Promise.all([
      this.people.clubs([...clubIds, ...items.flatMap((i) => (i.club_id ? [i.club_id] : []))]),
      this.people.names(items.map((i) => i.verified_by)),
      this.projects.find({ _id: { $in: projectIds } }, { name: 1 }).lean<Project[]>(),
      this.events.find({ _id: { $in: eventIds } }, { name: 1 }).lean<ClubEvent[]>(),
    ]);
    const club = (id: Types.ObjectId) => { const c = clubOf(id); return { id: c.id, name: { vi: c.name, en: c.name_en } }; };
    return {
      items: items.map((i) => ({
        id: String(i._id), category: i.category, title: i.title, role: i.role, description: i.description, start_date: i.start_date, end_date: i.end_date, club: i.club_id ? club(i.club_id) : null,
        project_id: i.project_id ? String(i.project_id) : "", event_id: i.event_id ? String(i.event_id) : "", status: i.status, visibility: i.visibility, source: i.source, last_comment: i.last_comment,
        verified_at: i.verified_at, verified_by: i.verified_by ? (nameOf(i.verified_by)?.name.includes("@") ? "" : nameOf(i.verified_by)?.name) : "",
        evidence: i.evidence.map((e) => ({ id: String(e._id), kind: e.kind, name: e.name, url: e.kind === "link" ? e.url : this.files.signDocLink(e.file_id!) })),
        actions: portfolioActionsFor(i.status as PortfolioStatus, "owner").filter((a) => !(i.source && a === "withdraw")), editable: !i.source && PORTFOLIO_EDITABLE.includes(i.status as PortfolioStatus),
        shareable: PORTFOLIO_SHAREABLE.includes(i.status as PortfolioStatus),
      })),
      clubs: clubIds.map(club),
      projects: projects.map((x) => ({ id: String(x._id), name: x.name })),
      events: events.map((x) => ({ id: String(x._id), name: x.name })),
      share: { enabled: !!p.share?.enabled, token: p.share?.enabled ? p.share.token : "", show_school: !!p.share?.show_school, show_bio: !!p.share?.show_bio, show_clubs: p.share?.show_clubs !== false },
    };
  }

  /** Chỉ gắn được CLB, dự án, sự kiện mình thực sự tham gia */
  private async clean(d: PortfolioInput, user: AuthUser) {
    const uid = oid(user.id);
    if (d.club_id && !(await this.memberships.exists({ user_id: uid, club_id: d.club_id, status: "active" }))) throw refuse("Bạn không phải thành viên đang hoạt động của câu lạc bộ này", "club");
    if (d.project_id && !(await this.projectMembers.exists({ user_id: uid, project_id: d.project_id }))) throw refuse("Bạn không tham gia dự án này", "related");
    if (d.event_id && !(await this.regs.exists({ user_id: uid, event_id: d.event_id, attended_at: { $ne: null } }))) throw refuse("Bạn chưa điểm danh sự kiện này", "related");
    const id = (v: string) => (v ? new Types.ObjectId(v) : null);
    return { category: d.category, title: d.title, role: d.role, description: d.description, start_date: d.start_date, end_date: d.end_date, club_id: id(d.club_id), project_id: id(d.project_id), event_id: id(d.event_id) };
  }

  private parse(body: unknown) {
    const r = portfolioSchema.safeParse(body ?? {});
    if (!r.success) throw refuse("Thông tin chưa hợp lệ", r.error.issues[0]?.message ?? "invalid");
    return r.data;
  }

  @Post()
  async create(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.profile(user);
    if ((await this.service.items.countDocuments({ user_id: oid(user.id) })) >= 300) throw refuse("Hồ sơ đã có quá nhiều mục", "limit");
    const i = await this.service.items.create({ ...(await this.clean(this.parse(body), user)), user_id: oid(user.id) });
    return { ok: true, id: String(i._id) };
  }

  @Put(":id")
  async update(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    const i = await this.editable(id, user);
    await this.service.items.updateOne({ _id: i._id, status: i.status }, { $set: await this.clean(this.parse(body), user) });
    return { ok: true, id };
  }

  /** Chỉ xoá được nội dung chưa từng được xử lý (nháp, tự khai) — phần đã có lịch sử duyệt thì giữ lại */
  @Delete(":id")
  async remove(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const i = await this.own(id, user);
    if (i.source || !["draft", "self_declared"].includes(i.status) || i.submitted_at) throw refuse("Chỉ xoá được nội dung chưa gửi xác nhận", "locked");
    await this.service.items.deleteOne({ _id: i._id });
    for (const e of i.evidence) if (e.file_id) await this.files.remove("private_docs", e.file_id);
    return { ok: true };
  }

  @Post(":id/evidence")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 20 * 1024 * 1024 }, defParamCharset: "utf8" }))
  async addEvidence(@Param("id") id: string, @UploadedFile() file: Express.Multer.File | undefined, @Body() body: { url?: string; name?: string }, @CurrentUser() user: AuthUser) {
    const i = await this.editable(id, user);
    if (i.evidence.length >= MAX_EVIDENCE) throw refuse(`Tối đa ${MAX_EVIDENCE} minh chứng`, "limit");
    let row: Record<string, string>;
    if (file) {
      FilesService.assertAllowed(file, "private_docs");
      row = { kind: "file", name: file.originalname.slice(0, 200), file_id: await this.files.upload("private_docs", file, { owner: user.id, kind: "evidence", item: id }) };
    } else {
      const url = String(body?.url ?? "").trim();
      if (!/^https?:\/\/[^\s]+$/.test(url) || url.length > 1000) throw refuse("Đường dẫn phải bắt đầu bằng http(s)://", "url");
      row = { kind: "link", name: String(body?.name ?? "").trim().slice(0, 200) || url.slice(0, 200), url };
    }
    await this.service.items.updateOne({ _id: i._id }, { $push: { evidence: row } });
    return { ok: true };
  }

  @Delete(":id/evidence/:eid")
  async removeEvidence(@Param() p: { id: string; eid: string }, @CurrentUser() user: AuthUser) {
    const i = await this.editable(p.id, user);
    const e = i.evidence.find((x) => String(x._id) === p.eid);
    if (!e) throw new NotFoundException("Không tìm thấy");
    const r = await this.service.items.updateOne({ _id: i._id, status: i.status }, { $pull: { evidence: { _id: e._id } } });
    if (!r.matchedCount) throw refuse("Nội dung vừa được gửi đi", "locked");
    if (e.file_id) await this.files.remove("private_docs", e.file_id);
    return { ok: true };
  }

  /** Bật / tắt công khai từng mục (chỉ hiện khi đã bật chia sẻ hồ sơ) */
  @Post(":id/visibility")
  @HttpCode(200)
  async visibility(@Param("id") id: string, @Body() body: { public?: boolean }, @CurrentUser() user: AuthUser) {
    const i = await this.own(id, user);
    if (body?.public && !PORTFOLIO_SHAREABLE.includes(i.status as PortfolioStatus)) throw refuse("Mục này chưa công khai được", "state");
    await this.service.items.updateOne({ _id: i._id }, { visibility: body?.public ? "public" : "private" });
    return { ok: true };
  }

  /** Chia sẻ hồ sơ: bật → tạo link ngẫu nhiên; tắt hoặc tạo link mới → link cũ hết hiệu lực ngay */
  @Post("share")
  @HttpCode(200)
  async share(@Body() body: { enabled?: boolean; renew?: boolean; show_school?: boolean; show_bio?: boolean; show_clubs?: boolean }, @CurrentUser() user: AuthUser) {
    const p = await this.profile(user);
    const enabled = !!body?.enabled;
    const token = !enabled ? "" : p.share?.token && !body?.renew ? p.share.token : crypto.randomBytes(18).toString("base64url");
    await this.profiles.updateOne({ _id: p._id }, { $set: { share: { enabled, token, show_school: !!body?.show_school, show_bio: !!body?.show_bio, show_clubs: body?.show_clubs !== false } } });
    return { ok: true, token };
  }

  @Post(":id/:action")
  @HttpCode(200)
  async act(@Param() p: { id: string; action: string }, @CurrentUser() user: AuthUser) {
    await this.own(p.id, user);
    // thao tác của người kiểm tra (verify…) đi qua đây cũng bị luật từ chối vì actor là chủ hồ sơ (TC06)
    if (!PORTFOLIO_ACTIONS.includes(p.action as PortfolioAction)) throw new NotFoundException("Không tìm thấy");
    if (!OWNER_ACTIONS.includes(p.action as PortfolioAction)) throw new ForbiddenException({ message: "Bạn không tự xác nhận được hồ sơ của mình", code: "role" });
    return { ok: true, status: (await this.service.transition(p.id, p.action as PortfolioAction, user, "")).status };
  }
}

/** Kiểm tra minh chứng (UI21): Ban điều hành, ban chủ nhiệm quyết định; cố vấn, trưởng dự án nhận xét */
@Controller("api/portfolio")
@UseGuards(AuthGuard)
export class PortfolioReviewController {
  constructor(
    private readonly service: PortfolioService,
    private readonly people: PeopleService,
    private readonly files: FilesService,
    private readonly notify: NotificationsService,
    @InjectModel(M.ApprovalRecord) private readonly records: Model<ApprovalRecord>,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
  ) {}

  @Get()
  async list(@Query() q: { status?: string; club?: string; q?: string }, @CurrentUser() user: AuthUser) {
    const scope = await this.service.scopeFilter(user);
    if (!scope) throw new ForbiddenException("Bạn không có quyền làm việc này");
    const and: Record<string, unknown>[] = [scope, { source: "" }];
    if (q.status === "waiting") and.push({ status: { $in: ["submitted", "under_review"] } });
    else if (q.status) {
      if (!(PORTFOLIO_STATUSES as readonly string[]).includes(q.status)) throw new BadRequestException("Trạng thái không hợp lệ");
      and.push({ status: q.status });
    }
    if (q.club) and.push({ club_id: oid(q.club) });
    const text = String(q.q ?? "").trim().slice(0, 100);
    if (text) {
      const rx = new RegExp(escapeRegex(text), "i");
      const people = await this.profiles.distinct("user_id", { $or: [{ full_name: rx }, { member_code: rx }] });
      and.push({ $or: [{ title: rx }, { user_id: { $in: people } }] });
    }
    // chờ xử lý lâu nhất lên trước
    const rows = await this.service.items.find({ $and: and }).sort({ submitted_at: 1 }).limit(500).lean<PortfolioItem[]>();
    const [nameOf, clubOf] = await Promise.all([this.people.names(rows.map((r) => r.user_id)), this.people.clubs(rows.flatMap((r) => (r.club_id ? [r.club_id] : [])))]);
    return rows.map((i) => ({ id: String(i._id), title: i.title, category: i.category, member: nameOf(i.user_id), club: i.club_id ? clubOf(i.club_id).name : "", status: i.status, evidence: i.evidence.length, submitted_at: i.submitted_at }));
  }

  @Get(":id")
  async one(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const { i, access } = await this.service.load(id, user);
    if (access.owner) throw new NotFoundException("Không tìm thấy"); // hồ sơ của mình xem ở khu thành viên
    const history = await this.records.find({ subject_type: "portfolio_item", subject_id: i._id }).sort({ created_at: -1 }).lean<ApprovalRecord[]>();
    const [nameOf, clubOf] = await Promise.all([this.people.names([i.user_id, i.verified_by, ...history.map((h) => h.actor_id)]), this.people.clubs(i.club_id ? [i.club_id] : [])]);
    return {
      id: String(i._id), title: i.title, category: i.category, role: i.role, description: i.description, start_date: i.start_date, end_date: i.end_date, status: i.status, last_comment: i.last_comment,
      member: nameOf(i.user_id), club: i.club_id ? clubOf(i.club_id).name : "", verified_by: nameOf(i.verified_by)?.name ?? "", verified_at: i.verified_at,
      evidence: i.evidence.map((e) => ({ id: String(e._id), kind: e.kind, name: e.name, url: e.kind === "link" ? e.url : this.files.signDocLink(e.file_id!) })),
      history: history.map((h) => ({ id: String(h._id), at: h.created_at, action: h.action, new_status: h.new_status, comment: h.comment, actor: nameOf(h.actor_id)?.name ?? "" })),
      actions: access.reviewer ? portfolioActionsFor(i.status as PortfolioStatus, "reviewer") : [], can_comment: access.commenter,
    };
  }

  @Post(":id/comment")
  async comment(@Param("id") id: string, @Body() body: { comment?: string }, @CurrentUser() user: AuthUser) {
    const { i, access } = await this.service.load(id, user);
    if (!access.commenter) throw new ForbiddenException("Bạn không có quyền làm việc này");
    const comment = String(body?.comment ?? "").trim().slice(0, 2000);
    if (!comment) throw new BadRequestException("Cần ghi nhận xét");
    await this.records.create({ subject_type: "portfolio_item", subject_id: i._id, user_id: i.user_id, club_id: i.club_id, actor_id: new Types.ObjectId(user.id), action: "comment", previous_status: i.status, new_status: i.status, comment });
    await this.notify.send([i.user_id], { type: "portfolio.comment", email: false, title: { vi: "Có nhận xét về nội dung hồ sơ của bạn", en: "New comment on your portfolio item" }, body: { vi: `${i.title}\n${comment}`, en: `${i.title}\n${comment}` }, link: "/tai-khoan/ho-so-nang-luc" });
    return { ok: true };
  }

  @Post(":id/transition")
  @HttpCode(200)
  async transition(@Param("id") id: string, @Body() body: { action?: string; comment?: string }, @CurrentUser() user: AuthUser) {
    const action = String(body?.action) as PortfolioAction;
    if (!PORTFOLIO_ACTIONS.includes(action)) throw new BadRequestException("Thao tác không hợp lệ");
    return { ok: true, status: (await this.service.transition(id, action, user, body?.comment ?? "")).status };
  }
}

/** Hồ sơ năng lực chia sẻ qua link. Chỉ mục chủ hồ sơ đã chọn công khai; không bao giờ có email, điện thoại, ngày sinh, tệp minh chứng */
@Controller("api/v1/portfolio")
export class PublicPortfolioController {
  constructor(
    private readonly service: PortfolioService,
    private readonly people: PeopleService,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
  ) {}

  @Get(":token")
  async one(@Param("token") token: string) {
    const p = /^[\w-]{20,40}$/.test(token) ? await this.profiles.findOne({ "share.token": token, "share.enabled": true }).lean<MemberProfile>() : null;
    if (!p) throw new NotFoundException("Không có hồ sơ này");
    const [items, clubIds] = await Promise.all([
      this.service.items.find({ user_id: p.user_id, visibility: "public", status: { $in: PORTFOLIO_SHAREABLE } }).sort({ start_date: -1, created_at: -1 }).lean<PortfolioItem[]>(),
      p.share?.show_clubs !== false ? this.memberships.distinct("club_id", { user_id: p.user_id, status: "active" }) : [],
    ]);
    const clubOf = await this.people.clubs([...clubIds, ...items.flatMap((i) => (i.club_id ? [i.club_id] : []))]);
    const club = (id: Types.ObjectId) => ({ vi: clubOf(id).name, en: clubOf(id).name_en });
    return {
      full_name: p.full_name, school: p.share?.show_school ? p.school : "", bio: p.share?.show_bio ? p.bio : "", clubs: clubIds.map(club),
      items: items.map((i) => ({ id: String(i._id), category: i.category, title: i.title, role: i.role, description: i.description, start_date: i.start_date, end_date: i.end_date, club: i.club_id ? club(i.club_id) : null, verified: i.status === "verified", verified_at: i.status === "verified" ? i.verified_at : null })),
    };
  }
}
