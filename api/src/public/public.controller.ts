import { Body, Controller, Get, Logger, Options, Param, Post, Req, Res } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Request, Response } from "express";
import type { Model, Types } from "mongoose";
import { getBlueprint } from "@clb/shared/blueprints";
import { fieldsToZod } from "@clb/shared/blueprints/to-zod";
import { M, type Site } from "../db/schemas";
import { RateLimitService } from "../common/rate-limit.service";
import { clientIp } from "../common/util";
import { env } from "../env";
import { RolesService } from "../access/roles.service";
import { NotificationsService } from "../notify/notifications.service";

type Entry = { collection: string; slug: string; data: Record<string, unknown> };

/** Các địa chỉ của landing page (site_url có thể ghi nhiều, cách nhau bằng dấu phẩy) */
export function siteOrigins(site: Pick<Site, "site_url">) {
  return site.site_url
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean)
    .flatMap((u) => {
      try {
        return [new URL(u).origin];
      } catch {
        return [];
      }
    });
}

/** Trình duyệt gửi từ trang lạ → chặn. Không có Origin (gọi từ server của landing) → cho qua */
export const originAllowed = (req: Request, site: Site) => !req.headers.origin || siteOrigins(site).includes(req.headers.origin);

/** Header CORS: trả đúng origin đang gọi nếu nằm trong danh sách */
export function cors(req: Request, res: Response, site: Site) {
  const origin = req.headers.origin;
  if (origin && siteOrigins(site).includes(origin)) res.setHeader("access-control-allow-origin", origin);
  res.setHeader("vary", "origin");
}

/**
 * API công khai cho website:
 *   GET  /api/v1/sites/:site/content
 *   POST /api/v1/sites/:site/forms/:formType
 */
@Controller("api/v1/sites/:site")
export class PublicController {
  private readonly log = new Logger("PublicApi");

  constructor(
    private readonly limits: RateLimitService,
    private readonly roles: RolesService,
    private readonly notify: NotificationsService,
    @InjectModel(M.Site) private readonly sites: Model<Site>,
    @InjectModel(M.Entry) private readonly entries: Model<Entry>,
    @InjectModel(M.Submission) private readonly submissions: Model<{ _id: Types.ObjectId; site_id: Types.ObjectId; form_type: string; data: Record<string, unknown> }>,
  ) {}

  private site(slug: string) {
    return this.sites.findOne({ slug }).lean<Site>();
  }

  /** Trả lời câu hỏi CORS (OPTIONS) của trình duyệt */
  private async preflight(req: Request, res: Response, slug: string, methods: string) {
    const site = await this.site(slug);
    if (!site || !originAllowed(req, site)) return res.status(403).end();
    cors(req, res, site);
    res.setHeader("access-control-allow-methods", methods);
    res.setHeader("access-control-allow-headers", "content-type");
    res.setHeader("access-control-max-age", "86400");
    return res.status(204).end();
  }

  /**
   * Toàn bộ nội dung ĐÃ XUẤT BẢN của 1 site:
   * { singletons: { home: {...}, ... }, collections: { countries: [{ slug, ...data }], ... } }
   */
  @Get("content")
  async content(@Param("site") slug: string, @Req() req: Request, @Res() res: Response) {
    const site = await this.site(slug);
    if (!site) return res.status(404).json({ error: "Không có site này" });
    if (!originAllowed(req, site)) return res.status(403).json({ error: "Không được phép" });
    cors(req, res, site);

    const rows = await this.entries.find({ site_id: site._id, published: true }, { collection: 1, slug: 1, data: 1 }).sort({ sort: 1, slug: 1 }).lean();
    const singletons: Record<string, unknown> = {};
    const collections: Record<string, unknown[]> = {};
    for (const e of rows) {
      if (e.slug === "_") singletons[e.collection] = e.data;
      else (collections[e.collection] ??= []).push({ ...e.data, slug: e.slug });
    }
    res.setHeader("cache-control", "no-store");
    return res.json({ singletons, collections });
  }

  @Options("content")
  contentPreflight(@Param("site") slug: string, @Req() req: Request, @Res() res: Response) {
    return this.preflight(req, res, slug, "GET, OPTIONS");
  }

  /**
   * Nhận form: chặn trang lạ → giới hạn tần suất → kiểm tra theo blueprint → bỏ qua bot (ô bẫy "website")
   * → lưu vào submissions.
   */
  @Post("forms/:formType")
  async form(@Param() p: { site: string; formType: string }, @Body() body: Record<string, unknown> | undefined, @Req() req: Request, @Res() res: Response) {
    const site = await this.site(p.site);
    if (!site) return res.status(404).json({ message: "Không có site này" });
    cors(req, res, site);
    if (!originAllowed(req, site)) return res.status(403).json({ message: "Không được phép" });

    const form = getBlueprint(site.blueprint).forms[p.formType];
    if (!form) return res.status(404).json({ message: "Không có form này" });

    // web gọi từ server của nó thì kèm x-site-secret (= revalidate_secret) hoặc x-web-secret, và x-client-ip
    const trusted = req.headers["x-site-secret"] === site.revalidate_secret || (!!env.webSecret && req.headers["x-web-secret"] === env.webSecret);
    if (!trusted && req.headers["x-client-ip"]) {
      this.log.warn(`[form] ${site.slug}: x-client-ip bị bỏ qua vì khoá không khớp — kiểm tra REVALIDATE_SECRET / WEB_SECRET của web`);
    }
    const ip = clientIp(req, trusted);
    if (!(await this.limits.hit(`form:${site.slug}:${ip}`, 5, 60))) {
      return res.status(429).json({ message: "Bạn gửi quá nhanh, vui lòng thử lại sau 1 phút." });
    }

    if (body?.website) return res.json({ ok: true }); // bot điền ô bẫy → bỏ qua âm thầm
    const parsed = fieldsToZod(form.fields).safeParse(body ?? {});
    if (!parsed.success) return res.status(400).json({ message: "Thông tin chưa hợp lệ, vui lòng kiểm tra lại." });

    // chỉ giữ các trường đã khai báo trong blueprint
    const data = Object.fromEntries(Object.keys(form.fields).map((k) => [k, (parsed.data as Record<string, unknown>)[k]]));

    // gửi lại cùng 1 mã (mạng chập chờn, bấm 2 lần) → không ghi trùng. Mã do web sinh, không cần khai báo trong blueprint
    const requestId = typeof body?.request_id === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(body.request_id) ? body.request_id : "";
    if (requestId) {
      if (await this.submissions.exists({ site_id: site._id, "data.request_id": requestId })) return res.json({ ok: true, duplicate: true });
      data.request_id = requestId;
    }

    try {
      await this.submissions.create({ site_id: site._id, form_type: p.formType, data });
    } catch (e) {
      this.log.error(e);
      return res.status(500).json({ message: "Hệ thống đang bận, vui lòng thử lại sau." });
    }
    if (p.formType === "report")
      await this.notify.send(await this.roles.usersWithGlobal(["super_admin", "board"]), {
        type: "report.new", link: `/admin/${site.slug}/dang-ky?form=report`,
        title: { vi: "Có báo cáo / yêu cầu mới cần xử lý", en: "New report or request" }, body: { vi: String(data.message).slice(0, 300), en: String(data.message).slice(0, 300) },
      });
    return res.json({ ok: true });
  }

  @Options("forms/:formType")
  formPreflight(@Param("site") slug: string, @Req() req: Request, @Res() res: Response) {
    return this.preflight(req, res, slug, "POST, OPTIONS");
  }
}
