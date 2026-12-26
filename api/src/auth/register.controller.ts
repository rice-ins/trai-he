import { Body, Controller, HttpCode, HttpException, Logger, Post, Req } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Request } from "express";
import { Types, type Model } from "mongoose";
import { isMinor, registerSchema } from "@clb/shared/domain/member";
import { CODE_PREFIX } from "../env";
import { M, type Club, type Guardian, type MemberProfile, type Site, type User } from "../db/schemas";
import { RateLimitService } from "../common/rate-limit.service";
import { clientIp } from "../common/util";
import { AuditService } from "../audit/audit.service";
import { MembershipService } from "../members/membership.service";
import { NotificationsService } from "../notify/notifications.service";
import { AuthService } from "./auth.service";

type UserDoc = User & { _id: Types.ObjectId };
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/** tên không dấu, viết thường — để tìm "nguyen van a" ra "Nguyễn Văn A" */
export const nameKey = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim();

/** Lỗi kèm mã để web hiện đúng ngôn ngữ */
const fail = (status: number, code: string, message: string) => new HttpException({ message, code }, status);

/**
 * Đăng ký thành viên (SRS 3.2B, luồng 5.1):
 * điền form → kiểm tra email trùng → gửi mã xác thực → nhập mã → tạo mã thành viên + yêu cầu tham gia từng CLB → chờ duyệt.
 */
@Controller("api/auth")
export class RegisterController {
  private readonly log = new Logger("Register");

  constructor(
    private readonly auth: AuthService,
    private readonly limits: RateLimitService,
    private readonly memberships: MembershipService,
    private readonly notify: NotificationsService,
    private readonly audit: AuditService,
    @InjectModel(M.User) private readonly users: Model<User>,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
    @InjectModel(M.Guardian) private readonly guardians: Model<Guardian>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.Site) private readonly sites: Model<Site>,
    @InjectModel(M.Counter) private readonly counters: Model<{ _id: string; seq: number }>,
  ) {}

  private async throttle(key: string, max: number, seconds: number) {
    if (!(await this.limits.hit(key, max, seconds))) throw fail(429, "rate", "Thử quá nhiều lần, vui lòng đợi vài phút.");
  }

  private async siteId() {
    const site = await this.sites.findOne({ blueprint: "clb" }, { _id: 1 }).lean();
    if (!site) throw fail(500, "server", "Hệ thống chưa được khởi tạo");
    return site._id as Types.ObjectId;
  }

  /** Mã thành viên tăng dần theo năm: LUYT-2026-0001 */
  private async nextMemberCode() {
    const year = new Intl.DateTimeFormat("en-CA", { year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
    const c = await this.counters.findOneAndUpdate({ _id: `member-${year}` }, { $inc: { seq: 1 } }, { upsert: true, new: true }).lean();
    return `${CODE_PREFIX}-${year}-${String(c!.seq).padStart(4, "0")}`;
  }

  @Post("register")
  @HttpCode(200)
  async register(@Body() body: unknown, @Req() req: Request) {
    await this.throttle(`register:${clientIp(req)}`, 100, 900);
    const parsed = registerSchema.safeParse(body ?? {});
    if (!parsed.success) throw fail(400, parsed.error.issues[0]?.message ?? "invalid", "Thông tin chưa hợp lệ, vui lòng kiểm tra lại.");
    const d = parsed.data;

    const clubIds = [...new Set(d.club_ids)].map((id) => new Types.ObjectId(id));
    const open = await this.clubs.countDocuments({ _id: { $in: clubIds }, status: "active", recruiting: true });
    if (open !== clubIds.length) throw fail(400, "clubs", "Có câu lạc bộ không còn mở đợt tuyển, vui lòng chọn lại.");

    // email đã có tài khoản đã xác thực → báo lỗi (TC02). Chưa xác thực → cho đăng ký lại (ghi đè), gửi mã mới
    const existing = await this.users.findOne({ email: d.email }).lean<UserDoc>();
    if (existing && (existing.email_verified_at || !(await this.profiles.exists({ user_id: existing._id })))) {
      throw fail(409, "emailTaken", "Email này đã có tài khoản. Hãy đăng nhập hoặc dùng “Quên mật khẩu”.");
    }
    const password_hash = await this.auth.hashPassword(d.password);
    const user = existing
      ? (await this.users.findByIdAndUpdate(existing._id, { password_hash, password_changed_at: null }, { new: true }).lean<UserDoc>())!
      : ((await this.users.create({ email: d.email, password_hash })).toObject() as UserDoc);

    const now = new Date();
    await this.profiles.updateOne(
      { user_id: user._id },
      {
        $set: {
          full_name: d.full_name, name_key: nameKey(d.full_name), dob: d.dob, phone: d.phone, school: d.school, level: d.level, province: d.province,
          interests: d.interests, bio: d.bio, pending_club_ids: clubIds, locale: d.locale, consent_at: now,
        },
      },
      { upsert: true },
    );
    if (isMinor(d.dob) && d.guardian) {
      const g = d.guardian;
      await this.guardians.updateOne({ user_id: user._id }, { $set: { full_name: g.full_name, relationship: g.relationship, phone: g.phone, email: g.email, consent_at: now } }, { upsert: true });
    } else {
      await this.guardians.deleteOne({ user_id: user._id });
    }
    const mailed = await this.auth.sendEmailCode(d.email, await this.siteId(), d.locale);
    return { ok: true, email: d.email, mailed };
  }

  /** Gửi lại mã xác thực (chỉ khi email đang chờ xác thực; luôn trả lời giống nhau để không lộ email nào có tài khoản) */
  @Post("resend-code")
  @HttpCode(200)
  async resend(@Body() body: { email?: string }, @Req() req: Request) {
    const email = String(body?.email ?? "").trim().toLowerCase();
    await this.throttle(`resend:${clientIp(req)}`, 60, 900);
    await this.throttle(`resend:${email}`, 3, 900);
    const user = EMAIL.test(email) ? await this.users.findOne({ email, email_verified_at: null }).lean<UserDoc>() : null;
    const profile = user && (await this.profiles.findOne({ user_id: user._id }, { locale: 1 }).lean());
    if (user && profile) await this.auth.sendEmailCode(email, await this.siteId(), profile.locale === "en" ? "en" : "vi");
    return { ok: true };
  }

  /** Nhập mã xác thực: đúng → kích hoạt tài khoản, cấp mã thành viên, tạo yêu cầu tham gia từng CLB, đăng nhập luôn */
  @Post("verify-email")
  @HttpCode(200)
  async verify(@Body() body: { email?: string; code?: string }, @Req() req: Request) {
    const email = String(body?.email ?? "").trim().toLowerCase();
    await this.throttle(`verify:${clientIp(req)}`, 300, 900);
    const user = EMAIL.test(email) ? await this.users.findOne({ email }).lean<UserDoc>() : null;
    const profile = user && (await this.profiles.findOne({ user_id: user._id }).lean<MemberProfile>());
    if (!user || !profile || user.email_verified_at || !(await this.auth.consumeEmailCode(email, String(body?.code ?? "").trim(), await this.siteId()))) {
      throw fail(400, "code", "Mã không đúng hoặc đã hết hạn.");
    }

    await this.users.updateOne({ _id: user._id }, { email_verified_at: new Date(), account_status: "active" });
    const member_code = profile.member_code ?? (await this.nextMemberCode());
    await this.profiles.updateOne({ _id: profile._id }, { $set: { member_code, pending_club_ids: [] } });

    // mỗi CLB một yêu cầu độc lập (TC03); CLB vừa đóng tuyển trong lúc chờ thì bỏ qua, không làm hỏng việc kích hoạt
    let requested = 0;
    for (const clubId of profile.pending_club_ids ?? []) {
      try {
        await this.memberships.request(user._id, clubId as Types.ObjectId, null);
        requested++;
      } catch (e) {
        this.log.warn(`Bỏ qua yêu cầu tham gia CLB ${String(clubId)} của ${email}: ${e instanceof Error ? e.message : e}`);
      }
    }
    await this.notify.send([user._id], {
      type: "account.welcome",
      title: { vi: "Đăng ký thành công", en: "Registration complete" },
      body: {
        vi: `Mã thành viên của bạn là ${member_code}. Yêu cầu tham gia ${requested} câu lạc bộ đang chờ ban chủ nhiệm duyệt.`,
        en: `Your member ID is ${member_code}. Your request to join ${requested} club(s) is waiting for the club leaders to review.`,
      },
      link: "/tai-khoan",
    });
    await this.audit.write({ actor: { id: String(user._id), email }, action: "account.verify", targetType: "user", targetId: user._id, detail: member_code, ip: clientIp(req) });
    return { ...this.auth.sessionFor(user._id), member_code };
  }
}
