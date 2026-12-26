import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Headers, HttpCode, HttpException, NotFoundException, Param, Patch, Post, Query, Req, Res, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { InjectModel } from "@nestjs/mongoose";
import type { Request, Response } from "express";
import { Types, type Model } from "mongoose";
import {
  dateToVn, EVENT_ACTIONS, EVENT_PUBLIC_STATUSES, EVENT_STATUSES, eventActionsFor, eventSchema, guestSchema, REGISTRATION_LABELS, registrationBlock, surveySchema, vnToDate,
  type EventAction, type EventInput, type EventStatus,
} from "@clb/shared/domain/event";
import { todayVN } from "@clb/shared/domain/project";
import { env } from "../env";
import { M, type ApprovalRecord, type Club, type ClubEvent, type EventRegistration, type Project, type User } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { RolesService } from "../access/roles.service";
import { AuditService } from "../audit/audit.service";
import { FilesService } from "../files/files.service";
import { PeopleService } from "../common/people.service";
import { RateLimitService } from "../common/rate-limit.service";
import { sendExcel, vnTime } from "../common/excel";
import { clientIp, escapeRegex, oid, parse } from "../common/util";
import { EventsService } from "./events.service";

const EDITABLE: EventStatus[] = ["draft", "pending", "approved", "ongoing"];

/** Quản lý sự kiện (SRS 3.5, UI20): Ban điều hành quản lý mọi sự kiện; chủ nhiệm / phó chủ nhiệm quản lý sự kiện CLB mình; người phụ trách quản lý sự kiện được giao */
@Controller("api/events")
@UseGuards(AuthGuard)
export class EventsController {
  constructor(
    private readonly service: EventsService,
    private readonly roles: RolesService,
    private readonly people: PeopleService,
    private readonly files: FilesService,
    private readonly audit: AuditService,
    @InjectModel(M.Event) private readonly events: Model<ClubEvent>,
    @InjectModel(M.EventRegistration) private readonly regs: Model<EventRegistration>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.Project) private readonly projects: Model<Project>,
    @InjectModel(M.User) private readonly users: Model<User & { _id: Types.ObjectId }>,
    @InjectModel(M.ApprovalRecord) private readonly records: Model<ApprovalRecord>,
    @InjectModel(M.Counter) private readonly counters: Model<{ _id: string; seq: number }>,
  ) {}

  private async creatable(user: AuthUser) {
    const r = await this.roles.of(user.id);
    return this.clubs.find({ status: { $ne: "archived" }, ...(!r.board && { _id: { $in: r.managed } }) }, { name: 1, club_code: 1 }).sort({ sort: 1 }).lean<Club[]>();
  }

  @Get()
  async list(@Query() q: { club?: string; status?: string; q?: string }, @CurrentUser() user: AuthUser) {
    const and: Record<string, unknown>[] = [await this.service.scopeFilter(user)];
    if (q.club) and.push({ club_id: oid(q.club) });
    if (q.status) {
      if (!(EVENT_STATUSES as readonly string[]).includes(q.status)) throw new BadRequestException("Trạng thái không hợp lệ");
      and.push({ status: q.status });
    }
    const text = String(q.q ?? "").trim().slice(0, 100);
    if (text) {
      const rx = new RegExp(escapeRegex(text), "i");
      and.push({ $or: [{ "name.vi": rx }, { "name.en": rx }, { event_code: rx }] });
    }
    const [rows, clubs] = await Promise.all([this.events.find({ $and: and }).sort({ starts_at: -1 }).limit(500).lean<ClubEvent[]>(), this.creatable(user)]);
    const attended = await this.regs.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { event_id: { $in: rows.map((r) => r._id) }, attended_at: { $ne: null } } }, { $group: { _id: "$event_id", n: { $sum: 1 } } }]);
    const attendedOf = new Map(attended.map((a) => [String(a._id), a.n]));
    const clubOf = await this.people.clubs(rows.map((r) => r.club_id));
    return {
      items: rows.map((e) => ({ id: String(e._id), event_code: e.event_code, name: e.name, type: e.type, club: clubOf(e.club_id), starts_at: e.starts_at, ends_at: e.ends_at, status: e.status, capacity: e.capacity, taken: e.taken, attended: attendedOf.get(String(e._id)) ?? 0 })),
      clubs: clubs.map((c) => ({ id: String(c._id), name: c.name?.vi ?? "", club_code: c.club_code })),
      can_create: clubs.length > 0,
    };
  }

  @Get("options")
  async options(@Query("club") club: string, @CurrentUser() user: AuthUser) {
    const clubs = await this.creatable(user);
    if (!clubs.length) throw new ForbiddenException("Bạn không có quyền làm việc này");
    const id = clubs.find((c) => String(c._id) === club)?._id;
    const projects = id ? await this.projects.find({ club_id: id, kind: "project", status: { $in: ["approved", "running", "reporting"] } }, { name: 1, project_code: 1 }).lean<Project[]>() : [];
    return {
      clubs: clubs.map((c) => ({ id: String(c._id), name: c.name?.vi ?? "", club_code: c.club_code })),
      people: id ? await this.people.ofClubs([id]) : [],
      projects: projects.map((p) => ({ id: String(p._id), name: `${p.project_code} — ${p.name?.vi}` })),
    };
  }

  private async prepare(d: EventInput) {
    const club = new Types.ObjectId(d.club_id);
    if (!(await this.people.ofClubs([club])).some((p) => p.id === d.owner_id) && !(await this.roles.hasGlobal(d.owner_id, ["super_admin", "board"]))) throw new BadRequestException("Người phụ trách phải thuộc CLB tổ chức hoặc Ban điều hành");
    if (d.project_id && !(await this.projects.exists({ _id: d.project_id, club_id: club }))) throw new BadRequestException("Dự án không thuộc CLB tổ chức");
    return {
      name: { vi: d.name_vi, en: d.name_en }, type: d.type, club_id: club, owner_id: new Types.ObjectId(d.owner_id), project_id: d.project_id ? new Types.ObjectId(d.project_id) : null,
      starts_at: vnToDate(d.starts_at), ends_at: vnToDate(d.ends_at), register_deadline: d.register_deadline ? vnToDate(d.register_deadline) : null,
      format: d.format, location: d.location, meeting_url: d.meeting_url, capacity: d.capacity, audience: d.audience, needs_approval: d.needs_approval, registration_open: d.registration_open,
      content: { vi: d.content_vi, en: d.content_en },
    };
  }

  @Post()
  async create(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    const d = parse(eventSchema, body);
    if (!(await this.creatable(user)).some((c) => String(c._id) === d.club_id)) throw new ForbiddenException("Bạn chỉ tạo được sự kiện cho câu lạc bộ mình phụ trách");
    const data = await this.prepare(d);
    const year = todayVN().slice(0, 4);
    const c = await this.counters.findOneAndUpdate({ _id: `SK-${year}` }, { $inc: { seq: 1 } }, { upsert: true, new: true }).lean();
    const event_code = `SK-${year}-${String(c!.seq).padStart(4, "0")}`;
    const e = await this.events.create({ ...data, event_code, created_by: new Types.ObjectId(user.id) });
    await this.audit.write({ actor: user, action: "event.create", targetType: "event", targetId: e._id, detail: `${event_code}: ${d.name_vi}` });
    return { ok: true, id: String(e._id), event_code };
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    const { e, actors } = await this.service.load(id, user);
    if (!EDITABLE.includes(e.status as EventStatus)) throw new BadRequestException("Sự kiện đã đóng nên không sửa được");
    if (e.status === "pending" && !actors.includes("board")) throw new ForbiddenException("Sự kiện đang chờ duyệt nên không sửa được");
    const d = parse(eventSchema, body);
    if (d.club_id !== String(e.club_id)) throw new BadRequestException("Không đổi được CLB tổ chức sau khi tạo");
    const data = await this.prepare(d);
    // giảm sức chứa xuống dưới số đã đăng ký → từ chối; điều kiện nằm trong lệnh ghi để không đua với người đang đăng ký
    const r = await this.events.updateOne({ _id: e._id, ...(data.capacity > 0 && { taken: { $lte: data.capacity } }) }, { $set: { ...data, ...(+data.starts_at !== +e.starts_at && { reminded: false }) } });
    if (!r.matchedCount) throw new BadRequestException(`Đã có ${e.taken} người đăng ký, sức chứa không được nhỏ hơn số này`);
    await this.audit.write({ actor: user, action: "event.update", targetType: "event", targetId: e._id, detail: e.event_code });
    return { ok: true, id };
  }

  @Get(":id")
  async one(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    const { e, actors } = await this.service.load(id, user);
    const [regs, history] = await Promise.all([
      this.regs.find({ event_id: e._id }).sort({ created_at: 1 }).lean<EventRegistration[]>(),
      this.records.find({ subject_type: "event", subject_id: e._id }).sort({ created_at: -1 }).lean<ApprovalRecord[]>(),
    ]);
    const [nameOf, clubOf, project] = await Promise.all([
      this.people.names([e.owner_id, ...regs.map((r) => r.user_id), ...history.map((h) => h.actor_id)]),
      this.people.clubs([e.club_id]),
      e.project_id ? this.projects.findById(e.project_id, { name: 1, project_code: 1 }).lean<Project>() : null,
    ]);
    const surveys = regs.flatMap((r) => (r.survey ? [r.survey] : []));
    const status = e.status as EventStatus;
    return {
      id: String(e._id), event_code: e.event_code, name: e.name, type: e.type, club: clubOf(e.club_id), owner: nameOf(e.owner_id), project: project ? { id: String(project._id), name: `${project.project_code} — ${project.name?.vi}` } : null,
      starts_at: e.starts_at, ends_at: e.ends_at, register_deadline: e.register_deadline,
      // giá trị cho ô nhập ngày giờ (giờ Việt Nam)
      form: { starts_at: dateToVn(e.starts_at), ends_at: dateToVn(e.ends_at), register_deadline: dateToVn(e.register_deadline) },
      format: e.format, location: e.location, meeting_url: e.meeting_url, capacity: e.capacity, taken: e.taken, audience: e.audience, needs_approval: e.needs_approval, registration_open: e.registration_open,
      content: e.content, banner: e.banner, status, last_comment: e.last_comment, summary: e.summary,
      registrations: regs.map((r) => ({ id: String(r._id), name: r.user_id ? (nameOf(r.user_id)?.name ?? "") : (r.guest?.full_name ?? ""), code: r.user_id ? (nameOf(r.user_id)?.code ?? "") : "", guest: !r.user_id, email: r.guest?.email ?? "", phone: r.guest?.phone ?? "", status: r.status, at: r.created_at, attended_at: r.attended_at, checkin_method: r.checkin_method, comment: r.comment })),
      survey: { count: surveys.length, average: surveys.length ? Math.round((surveys.reduce((s, x) => s + (x.rating ?? 0), 0) / surveys.length) * 10) / 10 : 0, comments: surveys.filter((s) => s.comment).map((s) => ({ rating: s.rating, comment: s.comment })) },
      history: history.map((h) => ({ id: String(h._id), at: h.created_at, action: h.action, new_status: h.new_status, comment: h.comment, actor: nameOf(h.actor_id)?.name ?? "" })),
      actions: eventActionsFor(status, actors),
      checkin_path: status === "ongoing" ? `/diem-danh/${this.service.checkinToken(e)}` : "",
      can: { edit: EDITABLE.includes(status) && (status !== "pending" || actors.includes("board")) },
    };
  }

  @Post(":id/transition")
  @HttpCode(200)
  async transition(@Param("id") id: string, @Body() body: { action?: string; comment?: string }, @CurrentUser() user: AuthUser) {
    const action = String(body?.action) as EventAction;
    if (!EVENT_ACTIONS.includes(action)) throw new BadRequestException("Thao tác không hợp lệ");
    return { ok: true, status: (await this.service.transition(id, action, user, body?.comment ?? "")).status };
  }

  @Post(":id/banner")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 10 * 1024 * 1024 }, defParamCharset: "utf8" }))
  async banner(@Param("id") id: string, @UploadedFile() file: Express.Multer.File | undefined, @CurrentUser() user: AuthUser) {
    const { e } = await this.service.load(id, user);
    if (!file) throw new BadRequestException("Chưa chọn ảnh");
    FilesService.assertAllowed(file, "media");
    if (!file.mimetype.startsWith("image/")) throw new BadRequestException("Banner phải là ảnh");
    const fid = await this.files.upload("media", file, { event: String(e._id), uploaded_by: user.id });
    const banner = `/files/media/${fid}/${FilesService.safeName(file.originalname)}`;
    await this.events.updateOne({ _id: e._id }, { banner });
    return { ok: true, banner };
  }

  @Post(":id/registrations/:regId/:decision")
  @HttpCode(200)
  async decide(@Param() p: { id: string; regId: string; decision: string }, @Body() body: { comment?: string }, @CurrentUser() user: AuthUser) {
    const { e } = await this.service.load(p.id, user);
    if (p.decision === "confirm" || p.decision === "reject") await this.service.decide(e, p.regId, p.decision, user, body?.comment ?? "");
    else if (p.decision === "attend" || p.decision === "absent") await this.service.checkinManual(e, p.regId, p.decision === "attend", user);
    else throw new NotFoundException("Không tìm thấy");
    return { ok: true };
  }

  /** Danh sách đăng ký, điểm danh, khảo sát của 1 sự kiện */
  @Get(":id/export.xlsx")
  async export(@Param("id") id: string, @CurrentUser() user: AuthUser, @Res() res: Response) {
    const { e } = await this.service.load(id, user);
    const regs = await this.regs.find({ event_id: e._id }).sort({ created_at: 1 }).lean<EventRegistration[]>();
    const [nameOf, users] = await Promise.all([this.people.names(regs.map((r) => r.user_id)), this.users.find({ _id: { $in: regs.flatMap((r) => (r.user_id ? [r.user_id] : [])) } }, { email: 1 }).lean()]);
    const emailOf = new Map(users.map((u) => [String(u._id), u.email]));
    await this.audit.write({ actor: user, action: "event.export", targetType: "event", targetId: e._id, detail: `${e.event_code}: ${regs.length} dòng` });
    await sendExcel(res, `${e.event_code}.xlsx`, [{
      name: "Đăng ký và điểm danh",
      columns: [{ header: "Họ và tên", width: 28 }, { header: "Mã thành viên", width: 18 }, { header: "Email", width: 30 }, { header: "Số điện thoại" }, { header: "Đối tượng", width: 14 }, { header: "Trạng thái" }, { header: "Đăng ký lúc" }, { header: "Điểm danh lúc" }, { header: "Hình thức điểm danh" }, { header: "Đánh giá (1–5)", width: 14 }, { header: "Góp ý", width: 50 }],
      rows: regs.map((r) => {
        const p = nameOf(r.user_id);
        return [p?.name ?? r.guest?.full_name, p?.code, r.user_id ? emailOf.get(String(r.user_id)) : r.guest?.email, r.guest?.phone, r.user_id ? "Thành viên" : "Khách", REGISTRATION_LABELS[r.status as keyof typeof REGISTRATION_LABELS].vi, vnTime(r.created_at), vnTime(r.attended_at), r.checkin_method === "qr" ? "Quét QR" : r.checkin_method === "manual" ? "Điểm danh tay" : "", r.survey?.rating, r.survey?.comment];
      }),
    }]);
  }
}

/** Sự kiện phía thành viên: đăng ký, hủy, điểm danh bằng QR, khảo sát — luôn theo tài khoản đang đăng nhập */
@Controller("api/me")
@UseGuards(AuthGuard)
export class MyEventsController {
  constructor(
    private readonly service: EventsService,
    private readonly people: PeopleService,
    @InjectModel(M.Event) private readonly events: Model<ClubEvent>,
    @InjectModel(M.EventRegistration) private readonly regs: Model<EventRegistration>,
  ) {}

  private async open(code: string) {
    const e = await this.events.findOne({ event_code: String(code).toUpperCase(), status: { $in: EVENT_PUBLIC_STATUSES } }).lean<ClubEvent>();
    if (!e) throw new NotFoundException("Không có sự kiện này");
    return e;
  }

  @Get("events")
  async mine(@CurrentUser() user: AuthUser) {
    const regs = await this.regs.find({ user_id: oid(user.id) }).lean<EventRegistration[]>();
    const events = await this.events.find({ _id: { $in: regs.map((r) => r.event_id) } }).sort({ starts_at: -1 }).lean<ClubEvent[]>();
    const clubOf = await this.people.clubs(events.map((e) => e.club_id));
    return events.map((e) => {
      const r = regs.find((x) => x.event_id.equals(e._id))!;
      return {
        event_code: e.event_code, name: e.name, club: clubOf(e.club_id), starts_at: e.starts_at, ends_at: e.ends_at, format: e.format, location: e.location, event_status: e.status,
        status: r.status, comment: r.comment, attended_at: r.attended_at,
        // link phòng họp chỉ hiện cho người đã được xác nhận, khi sự kiện còn diễn ra
        meeting_url: r.status === "confirmed" && (e.status === "approved" || e.status === "ongoing") ? e.meeting_url : "",
        can_cancel: e.status === "approved" && (r.status === "pending" || r.status === "confirmed"),
        can_survey: e.status === "ended" && !!r.attended_at && !r.survey, surveyed: !!r.survey,
      };
    });
  }

  @Get("events/:code")
  async status(@Param("code") code: string, @CurrentUser() user: AuthUser) {
    const e = await this.open(code);
    const r = await this.regs.findOne({ event_id: e._id, user_id: oid(user.id) }, { status: 1, attended_at: 1 }).lean<EventRegistration>();
    return { status: r?.status ?? "", attended: !!r?.attended_at };
  }

  @Post("events/:code/register")
  async register(@Param("code") code: string, @CurrentUser() user: AuthUser) {
    const r = await this.service.register(await this.open(code), { user: oid(user.id) });
    return { ok: true, status: r.status };
  }

  @Delete("events/:code/register")
  async cancel(@Param("code") code: string, @CurrentUser() user: AuthUser) {
    await this.service.cancelOwn(await this.open(code), oid(user.id));
    return { ok: true };
  }

  /** Khảo sát sau sự kiện: chỉ người đã điểm danh, mỗi người 1 lần */
  @Post("events/:code/survey")
  async survey(@Param("code") code: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    const e = await this.open(code);
    if (e.status !== "ended") throw new BadRequestException({ message: "Sự kiện chưa kết thúc", code: "closed" });
    const d = surveySchema.safeParse(body ?? {});
    if (!d.success) throw new BadRequestException({ message: "Chọn mức đánh giá từ 1 đến 5", code: "rating" });
    const r = await this.regs.updateOne({ event_id: e._id, user_id: oid(user.id), attended_at: { $ne: null }, survey: null }, { $set: { survey: { ...d.data, at: new Date() } } });
    if (!r.matchedCount) throw new BadRequestException({ message: "Bạn chưa điểm danh hoặc đã gửi khảo sát", code: "notRegistered" });
    return { ok: true };
  }

  /** Quét QR điểm danh */
  @Post("checkin")
  @HttpCode(200)
  async checkin(@Body() body: { token?: string }, @CurrentUser() user: AuthUser) {
    const r = await this.service.checkinByQr(String(body?.token ?? ""), oid(user.id));
    return { ok: true, already: r.already, at: r.at, event: { event_code: r.event.event_code, name: r.event.name } };
  }
}

/** Sự kiện trên trang công khai (UI07, UI08) + đăng ký của khách */
@Controller("api/v1/events")
export class PublicEventsController {
  constructor(
    private readonly service: EventsService,
    private readonly people: PeopleService,
    private readonly limits: RateLimitService,
    @InjectModel(M.Event) private readonly events: Model<ClubEvent>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
  ) {}

  private async card(rows: ClubEvent[]) {
    const clubOf = await this.people.clubs(rows.map((r) => r.club_id));
    return rows.map((e) => {
      const c = clubOf(e.club_id);
      return {
        event_code: e.event_code, name: e.name, type: e.type, club: { name: { vi: c.name, en: c.name_en }, slug: c.slug }, starts_at: e.starts_at, ends_at: e.ends_at, register_deadline: e.register_deadline,
        format: e.format, location: e.location, audience: e.audience, needs_approval: e.needs_approval, banner: e.banner, status: e.status, capacity: e.capacity, left: e.capacity ? Math.max(0, (e.capacity ?? 0) - (e.taken ?? 0)) : null, block: registrationBlock(e),
      };
    });
  }

  @Get()
  async list(@Query() q: { club?: string }) {
    const filter: Record<string, unknown> = { status: { $in: EVENT_PUBLIC_STATUSES } };
    if (q.club) filter.club_id = (await this.clubs.findOne({ slug: String(q.club) }, { _id: 1 }).lean())?._id ?? new Types.ObjectId();
    return this.card(await this.events.find(filter).sort({ starts_at: -1 }).limit(300).lean<ClubEvent[]>());
  }

  private async open(code: string) {
    const e = await this.events.findOne({ event_code: String(code).toUpperCase(), status: { $in: EVENT_PUBLIC_STATUSES } }).lean<ClubEvent>();
    if (!e) throw new NotFoundException("Không có sự kiện này");
    return e;
  }

  @Get(":code")
  async one(@Param("code") code: string) {
    const e = await this.open(code);
    return { ...(await this.card([e]))[0], content: e.content, summary: e.status === "ended" ? e.summary : "" };
  }

  /** Khách đăng ký: chỉ nhận từ server của web (kèm khoá), tối đa 60 lần / phút / IP (nhiều khách chung một mạng) */
  @Post(":code/register")
  async register(@Param("code") code: string, @Body() body: unknown, @Headers("x-web-secret") secret: string, @Req() req: Request) {
    if (!env.webSecret || secret !== env.webSecret) throw new ForbiddenException("Không được phép");
    if (!(await this.limits.hit(`event:${clientIp(req)}`, 60, 60))) throw new HttpException({ message: "Thử quá nhiều lần", code: "rate" }, 429);
    const d = guestSchema.safeParse(body ?? {});
    if (!d.success) throw new BadRequestException({ message: "Thông tin chưa hợp lệ", code: d.error.issues[0]?.message ?? "invalid" });
    const r = await this.service.register(await this.open(code), { guest: d.data });
    return { ok: true, status: r.status };
  }
}
