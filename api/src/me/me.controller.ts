import { BadRequestException, Body, Controller, Get, HttpCode, NotFoundException, Param, Post, Put, Query, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { guardianSchema, MEMBERSHIP_ACTIONS, profileCompleteness, profileSchema, type MembershipAction } from "@clb/shared/domain/member";
import { M, type Club, type ClubMembership, type Guardian, type MemberProfile, type Notification } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { nameKey } from "../auth/register.controller";
import { FilesService } from "../files/files.service";
import { MembershipService } from "../members/membership.service";
import { oid, out, outAll } from "../common/util";

const OWNER_ACTIONS: MembershipAction[] = ["resubmit", "leave", "reapply"];
const AVATAR = /^image\/(jpeg|png|webp)$/;

/**
 * Khu vực thành viên: mọi API ở đây chỉ đọc / sửa dữ liệu của CHÍNH người đang đăng nhập (lọc theo user.id lấy từ phiên,
 * không nhận id người dùng từ ngoài vào) → không xem được dữ liệu của người khác (TC04).
 */
@Controller("api/me")
@UseGuards(AuthGuard)
export class MeController {
  constructor(
    private readonly files: FilesService,
    private readonly membershipService: MembershipService,
    @InjectModel(M.MemberProfile) private readonly profiles: Model<MemberProfile>,
    @InjectModel(M.Guardian) private readonly guardians: Model<Guardian>,
    @InjectModel(M.ClubMembership) private readonly memberships: Model<ClubMembership>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
    @InjectModel(M.Notification) private readonly notes: Model<Notification>,
  ) {}

  private async profile(user: AuthUser) {
    const p = await this.profiles.findOne({ user_id: oid(user.id) }).lean<MemberProfile>();
    if (!p) throw new NotFoundException("Tài khoản chưa có hồ sơ thành viên");
    return p;
  }

  /** Ảnh đại diện là tệp riêng tư: chỉ trả link có hạn 5 phút */
  private avatarUrl(p: Pick<MemberProfile, "avatar">) {
    return p.avatar ? this.files.signDocLink(p.avatar) : "";
  }

  /** Dashboard cá nhân (UI12): hồ sơ, các CLB, thông báo mới, tiến trình hoàn thiện hồ sơ */
  @Get()
  async overview(@CurrentUser() user: AuthUser) {
    const uid = oid(user.id);
    const p = await this.profile(user);
    const [guardian, rows, unread, recent] = await Promise.all([
      this.guardians.findOne({ user_id: uid }).lean<Guardian>(),
      this.memberships.find({ user_id: uid }).sort({ created_at: 1 }).lean<ClubMembership[]>(),
      this.notes.countDocuments({ user_id: uid, read_at: null }),
      this.notes.find({ user_id: uid }).sort({ created_at: -1 }).limit(5).lean<Notification[]>(),
    ]);
    const clubs = await this.clubs.find({ _id: { $in: rows.map((r) => r.club_id) } }, { name: 1, slug: 1, club_code: 1, logo: 1 }).lean<Club[]>();
    const clubOf = new Map(clubs.map((c) => [String(c._id), c]));
    return {
      email: user.email,
      profile: { ...out(p), avatar_url: this.avatarUrl(p), pending_club_ids: undefined },
      guardian: guardian ? out(guardian) : null,
      completeness: profileCompleteness({ ...p, dob: p.dob ?? "", phone: p.phone ?? "", school: p.school ?? "", province: p.province ?? "", bio: p.bio ?? "", avatar: p.avatar ?? "" }),
      memberships: rows.map((r) => {
        const c = clubOf.get(String(r.club_id));
        return { ...out(r), club: c ? { id: String(c._id), name: c.name, slug: c.slug, club_code: c.club_code, logo: c.logo } : null };
      }),
      unread,
      notifications: outAll(recent),
    };
  }

  /** Thành viên tự cập nhật hồ sơ của mình */
  @Put("profile")
  async saveProfile(@Body() body: Record<string, unknown>, @CurrentUser() user: AuthUser) {
    const p = await this.profile(user);
    const parsed = profileSchema.safeParse(body ?? {});
    if (!parsed.success) throw new BadRequestException({ message: "Thông tin chưa hợp lệ, vui lòng kiểm tra lại.", code: parsed.error.issues[0]?.message ?? "invalid" });
    const d = parsed.data;
    await this.profiles.updateOne({ _id: p._id }, { $set: { ...d, name_key: nameKey(d.full_name), ...(body.locale === "en" || body.locale === "vi" ? { locale: body.locale } : {}) } });
    return { ok: true };
  }

  /** Khai / sửa thông tin phụ huynh, người giám hộ. Sửa là phải xác nhận lại sự đồng ý → ghi thời điểm mới */
  @Put("guardian")
  async saveGuardian(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.profile(user);
    const parsed = guardianSchema.safeParse(body ?? {});
    if (!parsed.success) throw new BadRequestException({ message: "Thông tin chưa hợp lệ, vui lòng kiểm tra lại.", code: parsed.error.issues[0]?.message ?? "invalid" });
    const { consent: _, ...d } = parsed.data;
    await this.guardians.updateOne({ user_id: oid(user.id) }, { $set: { ...d, consent_at: new Date() } }, { upsert: true });
    return { ok: true };
  }

  @Post("avatar")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 5 * 1024 * 1024 }, defParamCharset: "utf8" }))
  async avatar(@UploadedFile() file: Express.Multer.File | undefined, @CurrentUser() user: AuthUser) {
    const p = await this.profile(user);
    if (!file) throw new BadRequestException("Chưa chọn ảnh");
    FilesService.assertAllowed(file, "private_docs");
    if (!AVATAR.test(file.mimetype)) throw new BadRequestException("Ảnh đại diện chỉ nhận JPG, PNG hoặc WEBP");
    const id = await this.files.upload("private_docs", file, { owner: user.id, kind: "avatar" });
    await this.profiles.updateOne({ _id: p._id }, { $set: { avatar: id } });
    if (p.avatar) await this.files.remove("private_docs", p.avatar);
    return { ok: true, avatar_url: this.files.signDocLink(id) };
  }

  /** Các CLB đang tuyển mà mình chưa có yêu cầu / chưa tham gia */
  @Get("clubs-open")
  async openClubs(@CurrentUser() user: AuthUser) {
    const mine = await this.memberships.find({ user_id: oid(user.id) }, { club_id: 1 }).lean();
    const rows = await this.clubs.find({ status: "active", recruiting: true, _id: { $nin: mine.map((m) => m.club_id) } }, { name: 1, slug: 1, club_code: 1, summary: 1 }).sort({ sort: 1 }).lean<Club[]>();
    return outAll(rows);
  }

  /** Xin tham gia thêm 1 CLB */
  @Post("memberships")
  async join(@Body() body: { club_id?: string }, @CurrentUser() user: AuthUser) {
    await this.profile(user);
    return out(await this.membershipService.request(oid(user.id), oid(body?.club_id), user));
  }

  /** Thành viên gửi lại / rời CLB / đăng ký lại — chỉ trên yêu cầu của chính mình */
  @Post("memberships/:id/:action")
  @HttpCode(200)
  async act(@Param() p: { id: string; action: string }, @Body() body: { note?: string }, @CurrentUser() user: AuthUser) {
    if (!OWNER_ACTIONS.includes(p.action as MembershipAction) || !MEMBERSHIP_ACTIONS.includes(p.action as MembershipAction)) throw new NotFoundException("Không tìm thấy");
    const row = await this.memberships.findOne({ _id: oid(p.id), user_id: oid(user.id) }, { _id: 1 }).lean();
    if (!row) throw new NotFoundException("Không tìm thấy");
    return out(await this.membershipService.transition(p.id, p.action as MembershipAction, user, "", body?.note ?? ""));
  }

  @Get("notifications")
  async notifications(@Query("limit") limit: string, @CurrentUser() user: AuthUser) {
    const rows = await this.notes.find({ user_id: oid(user.id) }).sort({ created_at: -1 }).limit(Math.min(Number(limit) || 50, 200)).lean<Notification[]>();
    return outAll(rows);
  }

  /** Đánh dấu đã đọc: { ids: [...] } hoặc { all: true } */
  @Post("notifications/read")
  @HttpCode(200)
  async read(@Body() body: { ids?: string[]; all?: boolean }, @CurrentUser() user: AuthUser) {
    const filter: Record<string, unknown> = { user_id: oid(user.id), read_at: null };
    if (!body?.all) filter._id = { $in: (Array.isArray(body?.ids) ? body.ids : []).filter((i) => Types.ObjectId.isValid(i)).map((i) => new Types.ObjectId(i)) };
    await this.notes.updateMany(filter, { read_at: new Date() });
    return { ok: true };
  }
}
