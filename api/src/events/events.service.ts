import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import jwt from "jsonwebtoken";
import { Types, type Model } from "mongoose";
import { EVENT_ACTION_LABELS, eventMove, registrationBlock, type EventAction, type EventActor, type EventStatus, type RegistrationStatus } from "@clb/shared/domain/event";
import { env } from "../env";
import { M, type ApprovalRecord, type ClubEvent, type ClubMembership, type EventRegistration } from "../db/schemas";
import { RolesService } from "../access/roles.service";
import { AuditService } from "../audit/audit.service";
import { NotificationsService } from "../notify/notifications.service";
import { PortfolioService } from "../portfolio/portfolio.service";
import { MailService } from "../mail.service";
import { vnTime } from "../common/excel";
import { isDuplicate } from "../common/util";
import type { AuthUser } from "../auth/auth.service";

const REASON = { role: "Bạn không có quyền làm việc này", state: "Đã được xử lý hoặc không còn ở trạng thái này", comment: "Cần ghi nội dung / lý do" } as const;
const BLOCK = { closed: "Sự kiện chưa mở hoặc đã đóng đăng ký", deadline: "Đã hết hạn đăng ký", full: "Sự kiện đã hết chỗ" } as const;
const uniq = (ids: (Types.ObjectId | null | undefined)[]) => [...new Map(ids.filter(Boolean).map((i) => [String(i), i!])).values()];
type Guest = { full_name: string; email: string; phone: string };

/** Lỗi kèm mã để web hiện đúng ngôn ngữ */
const refuse = (code: keyof typeof BLOCK) => new BadRequestException({ message: BLOCK[code], code });

/** Nơi duy nhất đổi trạng thái sự kiện, giữ / trả chỗ và ghi điểm danh */
@Injectable()
export class EventsService {
  constructor(
    private readonly roles: RolesService,
    private readonly audit: AuditService,
    private readonly notify: NotificationsService,
    private readonly mail: MailService,
    private readonly portfolio: PortfolioService,
    @InjectModel(M.Event) private readonly events: Model<ClubEvent>,
    @InjectModel(M.EventRegistration) private readonly regs: Model<EventRegistration>,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
    @InjectModel(M.ApprovalRecord) private readonly records: Model<ApprovalRecord>,
  ) {}

  /** Sự kiện + vai của người quản lý; không quản lý → 404 */
  async load(id: string, user: AuthUser) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException("Không tìm thấy");
    const e = await this.events.findById(id).lean<ClubEvent>();
    if (!e) throw new NotFoundException("Không tìm thấy");
    const r = await this.roles.of(user.id);
    const actors: EventActor[] = [];
    if (r.board) actors.push("board");
    if (r.managed.some((c) => c.equals(e.club_id)) || String(e.owner_id) === user.id) actors.push("lead");
    if (!actors.length) throw new NotFoundException("Không tìm thấy");
    return { e, actors };
  }

  async scopeFilter(user: AuthUser): Promise<Record<string, unknown>> {
    const r = await this.roles.of(user.id);
    return r.board ? {} : { $or: [{ club_id: { $in: r.managed } }, { owner_id: new Types.ObjectId(user.id) }] };
  }

  async transition(id: string, action: EventAction, user: AuthUser, comment: string) {
    const { e, actors } = await this.load(id, user);
    const from = e.status as EventStatus;
    comment = String(comment ?? "").trim().slice(0, 5000);
    const move = eventMove(from, action, actors, comment);
    if (!move.ok) {
      if (move.reason === "role") throw new ForbiddenException(REASON.role);
      throw new BadRequestException(REASON[move.reason]);
    }
    const set: Record<string, unknown> = { status: move.to };
    if (action === "finish") set.summary = comment;
    else if (action !== "start" && action !== "submit") set.last_comment = comment;
    const updated = await this.events.findOneAndUpdate({ _id: e._id, status: from }, { $set: set }, { new: true }).lean<ClubEvent>();
    if (!updated) throw new BadRequestException(REASON.state);
    const actor = new Types.ObjectId(user.id);
    await this.records.create({ subject_type: "event", subject_id: e._id, club_id: e.club_id, actor_id: actor, action, previous_status: from, new_status: move.to, comment });

    if (action === "finish") await this.portfolio.fromEvent(updated, actor);
    const side = uniq([e.owner_id, e.created_by, ...(await this.roles.managersOf(e.club_id))]).filter((x) => !x.equals(actor));
    const label = EVENT_ACTION_LABELS[action];
    const vi = e.name?.vi ?? "";
    const en = e.name?.en || vi;
    const tail = comment && action !== "finish" ? `\n${comment}` : "";
    const adminLink = `/admin/su-kien/${e._id}`;
    const link = `/su-kien/${e.event_code.toLowerCase()}`;
    if (action === "submit") await this.notify.send((await this.roles.usersWithGlobal(["super_admin", "board"])).filter((x) => !x.equals(actor)), { type: "event.submit", title: { vi: "Có sự kiện chờ duyệt", en: "An event awaits approval" }, body: { vi, en }, link: adminLink });
    if (action === "return" || action === "approve") await this.notify.send(side, { type: `event.${action}`, title: { vi: `Sự kiện: ${label.vi.toLowerCase()}`, en: `Event: ${label.en.toLowerCase()}` }, body: { vi: vi + tail, en: en + tail }, link: adminLink });
    if (action === "approve") {
      // báo cho thành viên CLB tổ chức (trong hệ thống; không gửi email hàng loạt)
      const members = await this.memberships.distinct("user_id", { club_id: e.club_id, status: "active" });
      await this.notify.send(members, { type: "event.new", email: false, title: { vi: "Sự kiện mới của câu lạc bộ", en: "New club event" }, body: { vi: `${vi}\n${vnTime(e.starts_at)}`, en: `${en}\n${vnTime(e.starts_at)}` }, link });
    }
    if (action === "cancel" && EVENT_LIVE.includes(from)) {
      const rows = await this.regs.find({ event_id: e._id, status: { $in: ["pending", "confirmed"] } }).lean<EventRegistration[]>();
      const text = { title: { vi: "Sự kiện đã bị hủy", en: "Event cancelled" }, body: { vi: vi + tail, en: en + tail } };
      await this.notify.send(rows.flatMap((r) => (r.user_id ? [r.user_id] : [])), { type: "event.cancel", ...text, link: "/tai-khoan/su-kien" });
      for (const r of rows) if (r.guest?.email) this.mailGuest(r.guest.email, text.title.vi, text.body.vi);
    }
    await this.audit.write({ actor: user, action: `event.${action}`, targetType: "event", targetId: e._id, detail: `${e.event_code}: ${from} → ${move.to}${comment ? ` — ${comment}` : ""}` });
    return updated;
  }

  private mailGuest(to: string, title: string, body: string) {
    void this.mail.send(to, title, body, undefined, { logBody: true }).catch(() => undefined);
  }

  /**
   * Đăng ký. Giữ chỗ bằng 1 lệnh cập nhật có điều kiện "taken < capacity" — nhiều người bấm cùng lúc vẫn không vượt sức chứa (TC11).
   * Ghi dòng đăng ký không được (đã đăng ký rồi) thì trả lại chỗ.
   */
  async register(e: ClubEvent, who: { user?: Types.ObjectId; guest?: Guest }) {
    if (e.audience !== "public" && !who.user) throw new ForbiddenException({ message: "Sự kiện chỉ dành cho thành viên", code: "members" });
    const key = who.user ? `u:${who.user}` : `g:${who.guest!.email}`;
    const before = await this.regs.findOne({ event_id: e._id, who: key }).lean<EventRegistration>();
    if (before && (before.status === "pending" || before.status === "confirmed")) throw new BadRequestException({ message: "Bạn đã đăng ký sự kiện này", code: "already" });
    if (before?.status === "rejected") throw new BadRequestException({ message: "Đăng ký của bạn đã bị từ chối", code: "rejected" });
    const now = new Date();
    const seat = await this.events
      .findOneAndUpdate(
        {
          _id: e._id, status: "approved", registration_open: true,
          $expr: { $and: [{ $gt: [{ $ifNull: ["$register_deadline", "$starts_at"] }, now] }, { $or: [{ $eq: ["$capacity", 0] }, { $lt: ["$taken", "$capacity"] }] }] },
        },
        { $inc: { taken: 1 } },
        { new: true },
      )
      .lean<ClubEvent>();
    if (!seat) {
      const fresh = (await this.events.findById(e._id).lean<ClubEvent>()) ?? e;
      throw refuse(registrationBlock(fresh) || "full");
    }
    const status = seat.needs_approval ? "pending" : "confirmed";
    let row: EventRegistration | null = null;
    try {
      row = before
        ? // đăng ký lại sau khi tự hủy; điều kiện trạng thái cũ để 2 lần bấm liền nhau không giữ 2 chỗ
          await this.regs.findOneAndUpdate({ _id: before._id, status: "cancelled" }, { $set: { status, comment: "", ...(who.guest && { guest: who.guest }) } }, { new: true }).lean<EventRegistration>()
        : ((await this.regs.create({ event_id: e._id, who: key, user_id: who.user ?? null, guest: who.guest ?? null, status })).toObject() as EventRegistration);
    } catch (err) {
      if (!isDuplicate(err)) {
        await this.release(e._id);
        throw err;
      }
    }
    if (!row) {
      await this.release(e._id);
      throw new BadRequestException({ message: "Bạn đã đăng ký sự kiện này", code: "already" });
    }
    await this.tellRegistrant(seat, row);
    if (status === "pending")
      await this.notify.send(uniq([e.owner_id]), { type: "event.registration", email: false, title: { vi: "Có đăng ký sự kiện chờ duyệt", en: "Event registration awaiting approval" }, body: { vi: e.name?.vi ?? "", en: e.name?.en || e.name?.vi || "" }, link: `/admin/su-kien/${e._id}` });
    return row;
  }

  private release(eventId: Types.ObjectId) {
    return this.events.updateOne({ _id: eventId, taken: { $gt: 0 } }, { $inc: { taken: -1 } });
  }

  private async tellRegistrant(e: ClubEvent, r: EventRegistration, note = "") {
    const T: Record<string, { vi: string; en: string }> = {
      confirmed: { vi: "Đã xác nhận đăng ký sự kiện", en: "Event registration confirmed" },
      pending: { vi: "Đã nhận đăng ký, chờ ban tổ chức duyệt", en: "Registration received, awaiting approval" },
      rejected: { vi: "Đăng ký sự kiện chưa được chấp nhận", en: "Event registration declined" },
    };
    const title = T[r.status];
    if (!title) return;
    const where = e.format === "online" ? { vi: "Trực tuyến", en: "Online" } : { vi: e.location ?? "", en: e.location ?? "" };
    const body = { vi: `${e.name?.vi}\nThời gian: ${vnTime(e.starts_at)}\nĐịa điểm: ${where.vi}${note && `\n${note}`}`, en: `${e.name?.en || e.name?.vi}\nTime: ${vnTime(e.starts_at)} (GMT+7)\nVenue: ${where.en}${note && `\n${note}`}` };
    if (r.user_id) await this.notify.send([r.user_id], { type: `event.reg_${r.status}`, title, body, link: "/tai-khoan/su-kien" });
    else if (r.guest?.email) this.mailGuest(r.guest.email, title.vi, body.vi + (r.status === "confirmed" && e.meeting_url ? `\nĐường dẫn tham dự: ${e.meeting_url}` : ""));
  }

  /** Người đăng ký tự hủy (trước khi sự kiện bắt đầu) → trả chỗ */
  async cancelOwn(e: ClubEvent, userId: Types.ObjectId) {
    if (e.status !== "approved") throw new BadRequestException({ message: "Sự kiện đã bắt đầu hoặc đã đóng", code: "closed" });
    const r = await this.regs.findOneAndUpdate({ event_id: e._id, user_id: userId, status: { $in: ["pending", "confirmed"] } }, { $set: { status: "cancelled" } }).lean();
    if (!r) throw new NotFoundException("Không tìm thấy");
    await this.release(e._id);
  }

  /** Ban tổ chức duyệt / từ chối 1 đăng ký */
  async decide(e: ClubEvent, regId: string, decision: "confirm" | "reject", user: AuthUser, comment: string) {
    if (!Types.ObjectId.isValid(regId)) throw new NotFoundException("Không tìm thấy");
    comment = String(comment ?? "").trim().slice(0, 1000);
    if (decision === "reject" && !comment) throw new BadRequestException("Cần ghi lý do từ chối");
    const from: RegistrationStatus[] = decision === "confirm" ? ["pending"] : ["pending", "confirmed"];
    const r = await this.regs
      .findOneAndUpdate({ _id: regId, event_id: e._id, status: { $in: from }, attended_at: null }, { $set: { status: decision === "confirm" ? "confirmed" : "rejected", comment } }, { new: true })
      .lean<EventRegistration>();
    if (!r) throw new BadRequestException(REASON.state);
    if (decision === "reject") await this.release(e._id);
    await this.tellRegistrant(e, r, comment && `Lý do: ${comment}`);
    await this.audit.write({ actor: user, action: `event.reg_${decision}`, targetType: "event", targetId: e._id, detail: `${e.event_code}${comment && ` — ${comment}`}` });
  }

  // ---------------------------------------------------------------- điểm danh
  /** Mã trong QR: chỉ dùng cho đúng 1 sự kiện, hết hạn 12 giờ sau khi sự kiện kết thúc */
  checkinToken(e: ClubEvent) {
    const exp = Math.floor(Math.max(new Date(e.ends_at).getTime(), Date.now()) / 1000) + 12 * 3600;
    return jwt.sign({ e: String(e._id), k: "checkin", exp }, env.jwtSecret);
  }

  async eventOfToken(token: string) {
    let id = "";
    try {
      const p = jwt.verify(token, env.jwtSecret) as { e?: string; k?: string };
      if (p.k === "checkin" && p.e) id = p.e;
    } catch {}
    const e = id ? await this.events.findById(id).lean<ClubEvent>() : null;
    if (!e) throw new NotFoundException({ message: "Mã điểm danh không đúng hoặc đã hết hạn", code: "badToken" });
    return e;
  }

  /** Thành viên quét QR: ghi đúng sự kiện trong mã và đúng tài khoản đang đăng nhập (TC12) */
  async checkinByQr(token: string, userId: Types.ObjectId) {
    const e = await this.eventOfToken(token);
    if (e.status !== "ongoing") throw new BadRequestException({ message: "Sự kiện chưa mở điểm danh hoặc đã kết thúc", code: "notOngoing" });
    const r = await this.regs.findOne({ event_id: e._id, user_id: userId }).lean<EventRegistration>();
    if (!r || r.status !== "confirmed") throw new BadRequestException({ message: "Bạn chưa có đăng ký được xác nhận cho sự kiện này", code: "notRegistered" });
    if (r.attended_at) return { event: e, already: true, at: r.attended_at };
    const at = new Date();
    await this.regs.updateOne({ _id: r._id, attended_at: null }, { $set: { attended_at: at, checkin_method: "qr", checked_by: userId } });
    return { event: e, already: false, at };
  }

  /** Điểm danh tay / bỏ điểm danh — ban tổ chức, khi sự kiện đang diễn ra hoặc vừa kết thúc */
  async checkinManual(e: ClubEvent, regId: string, present: boolean, user: AuthUser) {
    if (e.status !== "ongoing" && e.status !== "ended") throw new BadRequestException("Chỉ điểm danh khi sự kiện đang diễn ra hoặc đã kết thúc");
    if (!Types.ObjectId.isValid(regId)) throw new NotFoundException("Không tìm thấy");
    const r = await this.regs.updateOne(
      { _id: regId, event_id: e._id, status: "confirmed" },
      { $set: present ? { attended_at: new Date(), checkin_method: "manual", checked_by: new Types.ObjectId(user.id) } : { attended_at: null, checkin_method: "", checked_by: null } },
    );
    if (!r.matchedCount) throw new NotFoundException("Không tìm thấy");
    // sửa điểm danh sau khi sự kiện đã kết thúc → cập nhật lại hồ sơ năng lực
    if (e.status === "ended") await this.portfolio.fromEvent(e, new Types.ObjectId(user.id));
    await this.audit.write({ actor: user, action: present ? "event.checkin" : "event.checkin_undo", targetType: "event", targetId: e._id, detail: e.event_code });
  }

  /** Nhắc người đã xác nhận trước ~1 ngày (gọi từ /api/cron/reminders) */
  async remind() {
    const now = new Date();
    const rows = await this.events.find({ status: "approved", reminded: { $ne: true }, starts_at: { $gt: now, $lt: new Date(now.getTime() + 36 * 3600_000) } }).lean<ClubEvent[]>();
    for (const e of rows) {
      const regs = await this.regs.find({ event_id: e._id, status: "confirmed" }).lean<EventRegistration[]>();
      const body = { vi: `${e.name?.vi}\n${vnTime(e.starts_at)}${e.location ? ` — ${e.location}` : ""}`, en: `${e.name?.en || e.name?.vi}\n${vnTime(e.starts_at)} (GMT+7)${e.location ? ` — ${e.location}` : ""}` };
      await this.notify.send(regs.flatMap((r) => (r.user_id ? [r.user_id] : [])), { type: "event.reminder", title: { vi: "Sự kiện sắp diễn ra", en: "Your event is coming up" }, body, link: "/tai-khoan/su-kien" });
      for (const r of regs) if (r.guest?.email) this.mailGuest(r.guest.email, "Sự kiện sắp diễn ra", body.vi);
      await this.events.updateOne({ _id: e._id }, { reminded: true });
    }
    return rows.length;
  }
}
const EVENT_LIVE: EventStatus[] = ["approved", "ongoing"];
