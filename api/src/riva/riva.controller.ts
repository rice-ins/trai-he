import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, NotFoundException, Param, Post, Put, Query, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { InjectModel } from "@nestjs/mongoose";
import { Types, type Model } from "mongoose";
import { z } from "zod";
import { BRAND_STATUSES } from "@clb/shared/domain/portfolio";
import { getBlueprint } from "@clb/shared/blueprints";
import { fieldsToZod } from "@clb/shared/blueprints/to-zod";
import { M, type Advisor, type BrandRequest, type Club, type Site } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import type { AuthUser } from "../auth/auth.service";
import { RolesService } from "../access/roles.service";
import { AuditService } from "../audit/audit.service";
import { FilesService } from "../files/files.service";
import { NotificationsService } from "../notify/notifications.service";
import { PeopleService } from "../common/people.service";
import { oid, parse } from "../common/util";
import { revalidateSite } from "../sites/notify";

const text = (max: number) => z.string().trim().max(max).default("");
const i18n = (max: number) => z.object({ vi: text(max), en: text(max) }).default({ vi: "", en: "" });
const advisorSchema = z.object({
  name: z.string().trim().min(2, "Cần nhập họ tên").max(120), position: i18n(200), field: i18n(300), bio: i18n(5000), club_ids: z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(50).default([]), published: z.boolean().default(false), sort: z.coerce.number().int().min(0).max(9999).default(0),
});

/** Phân hệ bảo trợ RIVA (SRS 3.8): Đại diện RIVA và Ban điều hành quản lý hồ sơ bảo trợ, cố vấn; RIVA quyết định việc dùng tên và logo RIVA */
@Controller("api/riva")
@UseGuards(AuthGuard)
export class RivaController {
  constructor(
    private readonly roles: RolesService,
    private readonly people: PeopleService,
    private readonly files: FilesService,
    private readonly audit: AuditService,
    private readonly notify: NotificationsService,
    @InjectModel(M.Site) private readonly sites: Model<Site>,
    @InjectModel(M.Entry) private readonly entries: Model<{ data: Record<string, unknown> }>,
    @InjectModel(M.Advisor) private readonly advisors: Model<Advisor>,
    @InjectModel(M.BrandRequest) private readonly requests: Model<BrandRequest>,
    @InjectModel(M.Club) private readonly clubs: Model<Club>,
  ) {}

  private manage(user: AuthUser) {
    return this.roles.requireGlobal(user.id, ["super_admin", "board", "riva_rep"]);
  }

  // ---------------------------------------------------------------- hồ sơ bảo trợ (RIVA01) — cùng nội dung với trang Đối tác & Bảo trợ
  private async sponsorSite() {
    const site = await this.sites.findOne({ blueprint: "clb" }).lean<Site>();
    if (!site) throw new NotFoundException("Chưa có site");
    return site;
  }

  @Get("sponsor")
  async sponsor(@CurrentUser() user: AuthUser) {
    await this.manage(user);
    const site = await this.sponsorSite();
    return (await this.entries.findOne({ site_id: site._id, collection: "sponsor", slug: "_" }).lean())?.data ?? {};
  }

  @Put("sponsor")
  async saveSponsor(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.manage(user);
    const site = await this.sponsorSite();
    const data = parse(fieldsToZod(getBlueprint("clb").singletons.sponsor.fields), body, true);
    await this.entries.updateOne({ site_id: site._id, collection: "sponsor", slug: "_" }, { $set: { data, published: true, updated_at: new Date(), updated_by: oid(user.id) } }, { upsert: true });
    await this.audit.write({ actor: user, action: "riva.sponsor", detail: "Cập nhật hồ sơ bảo trợ" });
    await revalidateSite(site);
    return { ok: true };
  }

  // ---------------------------------------------------------------- cố vấn (RIVA02)
  @Get("advisors")
  async advisorList(@CurrentUser() user: AuthUser) {
    await this.manage(user);
    const rows = await this.advisors.find().sort({ sort: 1, created_at: 1 }).lean<Advisor[]>();
    const clubs = await this.clubs.find({ status: { $ne: "archived" } }, { name: 1, club_code: 1 }).sort({ sort: 1 }).lean<Club[]>();
    return { items: rows.map(({ _id, ...a }) => ({ ...a, id: String(_id) })), clubs: clubs.map((c) => ({ id: String(c._id), name: c.name?.vi ?? "", club_code: c.club_code })) };
  }

  private advisorData(body: unknown) {
    const d = parse(advisorSchema, body, true);
    return { ...d, club_ids: d.club_ids.map((c) => new Types.ObjectId(c)) };
  }

  @Post("advisors")
  async addAdvisor(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.manage(user);
    const a = await this.advisors.create(this.advisorData(body));
    await this.audit.write({ actor: user, action: "riva.advisor_add", targetType: "advisor", targetId: a._id, detail: a.name });
    await revalidateSite(await this.sponsorSite());
    return { ok: true, id: String(a._id) };
  }

  @Put("advisors/:id")
  async saveAdvisor(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: AuthUser) {
    await this.manage(user);
    const r = await this.advisors.updateOne({ _id: oid(id) }, { $set: this.advisorData(body) });
    if (!r.matchedCount) throw new NotFoundException("Không tìm thấy");
    await revalidateSite(await this.sponsorSite());
    return { ok: true, id };
  }

  @Delete("advisors/:id")
  async removeAdvisor(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    await this.manage(user);
    const a = await this.advisors.findOneAndDelete({ _id: oid(id) }).lean<Advisor>();
    if (!a) throw new NotFoundException("Không tìm thấy");
    await this.audit.write({ actor: user, action: "riva.advisor_remove", targetType: "advisor", targetId: a._id, detail: a.name });
    await revalidateSite(await this.sponsorSite());
    return { ok: true };
  }

  @Post("advisors/:id/photo")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 10 * 1024 * 1024 }, defParamCharset: "utf8" }))
  async photo(@Param("id") id: string, @UploadedFile() file: Express.Multer.File | undefined, @CurrentUser() user: AuthUser) {
    await this.manage(user);
    if (!file) throw new BadRequestException("Chưa chọn ảnh");
    FilesService.assertAllowed(file, "media");
    if (!file.mimetype.startsWith("image/")) throw new BadRequestException("Chỉ nhận ảnh");
    if (!(await this.advisors.exists({ _id: oid(id) }))) throw new NotFoundException("Không tìm thấy");
    const fid = await this.files.upload("media", file, { advisor: id, uploaded_by: user.id });
    await this.advisors.updateOne({ _id: oid(id) }, { photo: `/files/media/${fid}/${FilesService.safeName(file.originalname)}` });
    return { ok: true };
  }

  // ---------------------------------------------------------------- dùng nhận diện RIVA (RIVA08)
  @Get("brand")
  async brandList(@Query("status") status: string, @CurrentUser() user: AuthUser) {
    const r = await this.roles.of(user.id);
    const all = r.board || r.riva;
    if (!all && !r.managed.length) throw new ForbiddenException("Bạn không có quyền làm việc này");
    const rows = await this.requests.find({ ...(!all && { club_id: { $in: r.managed } }), ...((BRAND_STATUSES as readonly string[]).includes(status) && { status: status as (typeof BRAND_STATUSES)[number] }) }).sort({ created_at: -1 }).limit(300).lean<BrandRequest[]>();
    const [clubOf, nameOf, clubs] = await Promise.all([
      this.people.clubs(rows.map((x) => x.club_id)), this.people.names(rows.flatMap((x) => [x.created_by, x.decided_by])),
      this.clubs.find({ status: { $ne: "archived" }, ...(!r.board && { _id: { $in: r.managed } }) }, { name: 1, club_code: 1 }).sort({ sort: 1 }).lean<Club[]>(),
    ]);
    return {
      items: rows.map((x) => ({ id: String(x._id), title: x.title, purpose: x.purpose, club: clubOf(x.club_id).name, status: x.status, comment: x.comment, by: nameOf(x.created_by)?.name ?? "", at: x.created_at, decided_by: nameOf(x.decided_by)?.name ?? "", decided_at: x.decided_at, attachment: x.attachment?.file_id ? { name: x.attachment.name, url: this.files.signDocLink(x.attachment.file_id) } : null })),
      clubs: clubs.map((c) => ({ id: String(c._id), name: c.name?.vi ?? "", club_code: c.club_code })),
      can_decide: r.riva,
    };
  }

  @Post("brand")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 20 * 1024 * 1024 }, defParamCharset: "utf8" }))
  async addBrand(@UploadedFile() file: Express.Multer.File | undefined, @Body() body: { club_id?: string; title?: string; purpose?: string }, @CurrentUser() user: AuthUser) {
    const club = oid(body?.club_id);
    if (!(await this.roles.canManageClub(user.id, club))) throw new ForbiddenException("Bạn không có quyền làm việc này");
    const title = String(body?.title ?? "").trim().slice(0, 200);
    const purpose = String(body?.purpose ?? "").trim().slice(0, 3000);
    if (!title || !purpose) throw new BadRequestException("Cần nhập tên ấn phẩm / nội dung và mục đích sử dụng");
    let attachment = null;
    if (file) {
      FilesService.assertAllowed(file, "private_docs");
      attachment = { file_id: await this.files.upload("private_docs", file, { owner: user.id, kind: "brand" }), name: file.originalname.slice(0, 200) };
    }
    const b = await this.requests.create({ club_id: club, title, purpose, attachment, created_by: oid(user.id) });
    await this.notify.send(await this.roles.usersWithGlobal(["riva_rep"]), { type: "brand.request", title: { vi: "Có yêu cầu dùng tên / logo RIVA", en: "Request to use the RIVA name or logo" }, body: { vi: title, en: title }, link: "/admin/riva/nhan-dien" });
    return { ok: true, id: String(b._id) };
  }

  /** Chỉ Đại diện RIVA quyết định việc dùng nhận diện RIVA */
  @Post("brand/:id/:decision")
  @HttpCode(200)
  async decideBrand(@Param() p: { id: string; decision: string }, @Body() body: { comment?: string }, @CurrentUser() user: AuthUser) {
    await this.roles.requireGlobal(user.id, ["riva_rep"]);
    if (p.decision !== "approve" && p.decision !== "decline") throw new NotFoundException("Không tìm thấy");
    const comment = String(body?.comment ?? "").trim().slice(0, 2000);
    if (p.decision === "decline" && !comment) throw new BadRequestException("Cần ghi lý do");
    const b = await this.requests.findOneAndUpdate({ _id: oid(p.id), status: "pending" }, { $set: { status: p.decision === "approve" ? "approved" : "declined", comment, decided_by: oid(user.id), decided_at: new Date() } }, { new: true }).lean<BrandRequest>();
    if (!b) throw new BadRequestException("Yêu cầu đã được xử lý");
    const ok = p.decision === "approve";
    await this.notify.send(b.created_by ? [b.created_by] : [], { type: `brand.${p.decision}`, title: ok ? { vi: "RIVA cho phép dùng nhận diện", en: "RIVA approved your brand request" } : { vi: "RIVA không cho phép dùng nhận diện", en: "RIVA declined your brand request" }, body: { vi: `${b.title}${comment ? `\n${comment}` : ""}`, en: `${b.title}${comment ? `\n${comment}` : ""}` }, link: "/admin/riva/nhan-dien" });
    await this.audit.write({ actor: user, action: `riva.brand_${p.decision}`, targetType: "brand_request", targetId: b._id, detail: `${b.title}${comment ? ` — ${comment}` : ""}` });
    return { ok: true };
  }
}

/** Cố vấn hiện trên trang Đối tác & Bảo trợ */
@Controller("api/v1/advisors")
export class PublicAdvisorsController {
  constructor(
    private readonly people: PeopleService,
    @InjectModel(M.Advisor) private readonly advisors: Model<Advisor>,
  ) {}

  @Get()
  async list() {
    const rows = await this.advisors.find({ published: true }).sort({ sort: 1, created_at: 1 }).lean<Advisor[]>();
    const clubOf = await this.people.clubs(rows.flatMap((r) => r.club_ids));
    return rows.map((a) => ({ id: String(a._id), name: a.name, position: a.position, field: a.field, bio: a.bio, photo: a.photo, clubs: a.club_ids.map((c) => ({ vi: clubOf(c).name, en: clubOf(c).name_en })) }));
  }
}
