import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { InjectModel } from "@nestjs/mongoose";
import type { Model, Types } from "mongoose";
import { findSection, getBlueprint } from "@clb/shared/blueprints";
import { fieldsToZod } from "@clb/shared/blueprints/to-zod";
import { M, type Site, type User } from "../db/schemas";
import { AuthGuard, CurrentUser } from "../auth/auth.guard";
import { AuthService, type AuthUser } from "../auth/auth.service";
import { RolesService } from "../access/roles.service";
import { FilesService } from "../files/files.service";
import { EMAIL, inviteNote, isDuplicate, oid, out, outAll, parse } from "../common/util";
import { SiteAccessService } from "./site-access.service";
import { revalidateSite } from "./notify";

const SLUG = /^[a-z0-9-]+$/;
const STATUSES = ["moi", "da-lien-he", "xong"];
const ENTRY_FIELDS = { collection: 1, slug: 1, data: 1, sort: 1, published: 1, updated_at: 1 };

type Entry = { _id: Types.ObjectId; site_id: Types.ObjectId; collection: string; slug: string; data: Record<string, unknown>; sort: number; published: boolean };
type Submission = { _id: Types.ObjectId; site_id: Types.ObjectId; form_type: string; data: Record<string, unknown>; status: string; created_at: Date };
type Member = { site_id: Types.ObjectId; user_id: Types.ObjectId; role: string };

/** API trang quản trị nội dung web (/admin) — mọi thao tác đều kiểm tra người gọi là thành viên của site */
@Controller("api/sites")
@UseGuards(AuthGuard)
export class SitesController {
  constructor(
    private readonly roles: RolesService,
    private readonly access: SiteAccessService,
    private readonly auth: AuthService,
    private readonly files: FilesService,
    @InjectModel(M.Site) private readonly sites: Model<Site>,
    @InjectModel(M.Entry) private readonly entries: Model<Entry>,
    @InjectModel(M.Submission) private readonly submissions: Model<Submission>,
    @InjectModel(M.SiteMember) private readonly members: Model<Member>,
    @InjectModel(M.User) private readonly users: Model<User>,
  ) {}

  // ------------------------------------------------------------ site
  @Get()
  async mine(@CurrentUser() user: AuthUser) {
    return outAll(await this.access.mySites(user.id));
  }

  @Get(":site")
  async one(@Param("site") slug: string, @CurrentUser() user: AuthUser) {
    const { site, role } = await this.access.require(slug, user.id);
    return { site: out(site), role };
  }

  /** Owner lưu cài đặt site */
  @Patch(":site")
  async settings(@Param("site") slug: string, @CurrentUser() user: AuthUser, @Body() body: Record<string, unknown>) {
    const { site } = await this.access.require(slug, user.id, true);
    // chỉ cập nhật trường có trong body — gửi thiếu không làm mất giá trị đang có
    const set: Record<string, string> = {};
    if (typeof body.name === "string" && body.name.trim()) set.name = body.name.trim();
    for (const k of ["site_url", "revalidate_url"]) if (typeof body[k] === "string") set[k] = body[k].trim().replace(/\/$/, "");
    if (Object.keys(set).length) await this.sites.updateOne({ _id: site._id }, { $set: set });
    return { ok: true };
  }

  /** Thử gọi landing page làm mới dữ liệu */
  @Post(":site/revalidate")
  @HttpCode(200)
  async revalidate(@Param("site") slug: string, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(slug, user.id);
    return revalidateSite(site);
  }

  /** Tổng quan: số mục mỗi collection + số đăng ký mới */
  @Get(":site/stats")
  async stats(@Param("site") slug: string, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(slug, user.id);
    const [groups, fresh] = await Promise.all([
      this.entries.aggregate<{ _id: string; n: number }>([{ $match: { site_id: site._id } }, { $group: { _id: "$collection", n: { $sum: 1 } } }]),
      this.submissions.countDocuments({ site_id: site._id, status: "moi" }),
    ]);
    return { counts: Object.fromEntries(groups.map((g) => [g._id, g.n])), fresh };
  }

  // ------------------------------------------------------------ nội dung
  @Get(":site/entries")
  async list(@Param("site") slug: string, @Query("collection") collection: string, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(slug, user.id);
    return outAll(await this.entries.find({ site_id: site._id, collection: String(collection ?? "") }, ENTRY_FIELDS).sort({ sort: 1, slug: 1 }).lean());
  }

  @Get(":site/entries/:collection/:slug")
  async get(@Param() p: { site: string; collection: string; slug: string }, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(p.site, user.id);
    const e = await this.entries.findOne({ site_id: site._id, collection: p.collection, slug: p.slug }, ENTRY_FIELDS).lean();
    if (!e) throw new NotFoundException("Không có mục này");
    return out(e);
  }

  /** Lưu 1 mục: kiểm tra theo blueprint → ghi DB → báo landing page cập nhật. :slug là mã mới ("_" cho singleton) */
  @Put(":site/entries/:collection/:slug")
  async save(
    @Param() p: { site: string; collection: string; slug: string },
    @Body() body: { data?: unknown; published?: boolean; originalSlug?: string },
    @CurrentUser() user: AuthUser,
  ) {
    const { site } = await this.access.require(p.site, user.id);
    const section = findSection(getBlueprint(site.blueprint), p.collection);
    if (!section) throw new BadRequestException("Mục không tồn tại");

    const slug = section.type === "singleton" ? "_" : p.slug.trim();
    if (slug !== "_" && !SLUG.test(slug)) throw new BadRequestException("Mã chỉ gồm chữ thường không dấu, số và dấu gạch ngang");
    const data = parse(fieldsToZod(section.def.fields), body.data, true);

    const row = { site_id: site._id, collection: section.key, slug, data, published: body.published ?? true, updated_at: new Date(), updated_by: oid(user.id) };
    const renaming = body.originalSlug && body.originalSlug !== slug;
    try {
      if (renaming) {
        const r = await this.entries.updateOne({ site_id: site._id, collection: section.key, slug: body.originalSlug }, { $set: row });
        if (r.matchedCount === 0) throw new NotFoundException("Không có mục này");
      } else {
        await this.entries.updateOne({ site_id: site._id, collection: section.key, slug }, { $set: row }, { upsert: true });
      }
    } catch (e) {
      if (isDuplicate(e)) throw new BadRequestException("Mã này đã có, chọn mã khác");
      throw e;
    }
    const sync = await revalidateSite(site);
    return { ok: true, slug, synced: sync.ok, note: sync.reason };
  }

  @Delete(":site/entries/:collection/:slug")
  async remove(@Param() p: { site: string; collection: string; slug: string }, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(p.site, user.id);
    await this.entries.deleteOne({ site_id: site._id, collection: p.collection, slug: p.slug });
    await revalidateSite(site);
    return { ok: true };
  }

  @Patch(":site/entries/:collection/:slug/published")
  async publish(@Param() p: { site: string; collection: string; slug: string }, @Body() body: { published?: boolean }, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(p.site, user.id);
    await this.entries.updateOne({ site_id: site._id, collection: p.collection, slug: p.slug }, { published: !!body.published });
    await revalidateSite(site);
    return { ok: true };
  }

  /** Lưu thứ tự mới sau khi kéo thả (danh sách slug theo thứ tự) */
  @Post(":site/entries/:collection/reorder")
  @HttpCode(200)
  async reorder(@Param() p: { site: string; collection: string }, @Body() body: { slugs?: unknown }, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(p.site, user.id);
    const slugs = Array.isArray(body.slugs) ? body.slugs.map(String) : [];
    if (slugs.length) {
      await this.entries.bulkWrite(slugs.map((slug, i) => ({ updateOne: { filter: { site_id: site._id, collection: p.collection, slug }, update: { $set: { sort: i } } } })));
    }
    await revalidateSite(site);
    return { ok: true };
  }

  /** Tải ảnh / file cho nội dung web → link công khai /files/media/<id>/<tên> */
  @Post(":site/media")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 20 * 1024 * 1024 }, defParamCharset: "utf8" }))
  async media(@Param("site") slug: string, @UploadedFile() file: Express.Multer.File | undefined, @CurrentUser() user: AuthUser) {
    // ban chủ nhiệm (logo CLB mình) và Đại diện RIVA (logo bảo trợ) không sửa nội dung web nhưng cần tải ảnh lên
    const r = await this.roles.of(user.id);
    const site = r.managed.length || r.riva ? await this.sites.findOne({ slug }).lean<Site>() : (await this.access.require(slug, user.id)).site;
    if (!site) throw new NotFoundException("Không có site này");
    if (!file) throw new BadRequestException("Chưa chọn file");
    FilesService.assertAllowed(file, "media");
    const id = await this.files.upload("media", file, { site: site.slug, uploaded_by: user.id });
    return { path: `/files/media/${id}/${FilesService.safeName(file.originalname)}` };
  }

  // ------------------------------------------------------------ đăng ký từ landing page
  @Get(":site/submissions")
  async submissionsList(
    @Param("site") slug: string,
    @Query() q: { form?: string; status?: string; limit?: string },
    @CurrentUser() user: AuthUser,
  ) {
    const { site } = await this.access.require(slug, user.id);
    const filter: Record<string, unknown> = { site_id: site._id };
    if (q.form) filter.form_type = String(q.form);
    if (q.status) filter.status = String(q.status);
    const limit = Math.min(Number(q.limit) || 0, 100_000);
    return outAll(await this.submissions.find(filter).sort({ created_at: -1 }).limit(limit).lean());
  }

  /** Đổi trạng thái 1 lượt gửi form (moi → da-lien-he → xong). Trả về bản ghi sau khi cập nhật */
  @Patch(":site/submissions/:id")
  async submissionStatus(@Param() p: { site: string; id: string }, @Body() body: { status?: string }, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(p.site, user.id);
    if (!STATUSES.includes(String(body.status))) throw new BadRequestException("Trạng thái không hợp lệ");
    const updated = await this.submissions.findOneAndUpdate({ _id: oid(p.id), site_id: site._id }, { $set: { status: body.status } }, { new: true }).lean();
    if (!updated) throw new NotFoundException("Không tìm thấy");
    return out(updated);
  }

  // ------------------------------------------------------------ thành viên
  @Get(":site/members")
  async membersList(@Param("site") slug: string, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(slug, user.id);
    const [list, global] = await Promise.all([this.members.find({ site_id: site._id }).sort({ created_at: 1 }).lean(), this.access.globalEditors()]);
    const listed = new Set(list.map((m) => String(m.user_id)));
    // Super Admin / Ban điều hành tự có quyền sửa web (auto: không gỡ ở đây được — gỡ vai trò ở trang Phân quyền)
    const auto = global.filter((m) => !listed.has(m.user_id));
    const users = await this.users.find({ _id: { $in: [...list.map((m) => m.user_id), ...auto.map((m) => oid(m.user_id))] } }, { email: 1 }).lean();
    const email = new Map(users.map((u) => [String(u._id), u.email]));
    const mail = (id: unknown) => email.get(String(id)) ?? String(id);
    return [
      ...list.map((m) => ({ user_id: String(m.user_id), role: m.role, email: mail(m.user_id), auto: false })),
      ...auto.map((m) => ({ user_id: m.user_id, role: m.role, email: mail(m.user_id), auto: true })),
    ];
  }

  /** Owner mời 1 email vào site: chưa có tài khoản → gửi email mời đặt mật khẩu; có rồi → chỉ gán quyền */
  @Post(":site/members")
  async invite(@Param("site") slug: string, @Body() body: { email?: string; role?: string }, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(slug, user.id, true);
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!EMAIL.test(email)) throw new BadRequestException("Email không hợp lệ");
    const role = body.role === "owner" ? "owner" : "editor";
    const { userId, invited, mailed } = await this.auth.ensureAccount(email, `trang quản trị ${site.name}`);
    await this.members.updateOne({ site_id: site._id, user_id: userId }, { $set: { role } }, { upsert: true });
    return { ok: true, text: `Đã thêm ${email}.${inviteNote(invited, mailed)}` };
  }

  /** Owner gỡ quyền 1 thành viên (không tự gỡ chính mình) */
  @Delete(":site/members/:userId")
  async removeMember(@Param() p: { site: string; userId: string }, @CurrentUser() user: AuthUser) {
    const { site } = await this.access.require(p.site, user.id, true);
    if (p.userId === user.id) throw new BadRequestException("Không tự gỡ quyền của chính mình");
    await this.members.deleteOne({ site_id: site._id, user_id: oid(p.userId) });
    return { ok: true };
  }
}
