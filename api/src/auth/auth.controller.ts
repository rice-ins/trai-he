import { Body, Controller, Get, HttpCode, HttpException, Post, Req, UseGuards } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Request } from "express";
import { Types, type Model } from "mongoose";
import { cmsRoleOf, STAFF_ROLES, type Role } from "@clb/shared/domain/roles";
import { clientIp } from "../common/util";
import { M } from "../db/schemas";
import { RateLimitService } from "../common/rate-limit.service";
import { LibraryService } from "../library/library.controller";
import { AuditService } from "../audit/audit.service";
import { AuthGuard, CurrentUser } from "./auth.guard";
import { AuthService, type AuthUser } from "./auth.service";

const ipOf = (req: Request) => clientIp(req);

@Controller("api/auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limits: RateLimitService,
    private readonly audit: AuditService,
    private readonly library: LibraryService,
    @InjectModel(M.Event) private readonly events: Model<{ owner_id: Types.ObjectId }>,
    @InjectModel(M.RoleAssignment) private readonly roles: Model<{ role: Role; scope: string; scope_id: Types.ObjectId | null }>,
  ) {}

  /**
   * Giới hạn theo TÀI KHOẢN giữ chặt (chống dò mật khẩu); theo IP thì rộng, vì cả lớp / cả hội trường dùng chung một mạng WiFi
   * và cùng đăng nhập để điểm danh.
   */
  private async throttle(key: string, max: number, seconds: number) {
    if (!(await this.limits.hit(key, max, seconds))) throw new HttpException("Thử quá nhiều lần, vui lòng đợi vài phút.", 429);
  }

  /** Đăng nhập email + mật khẩu → { token, max_age } (Next.js lưu token vào cookie httpOnly) */
  @Post("login")
  @HttpCode(200)
  async login(@Body() body: { email?: string; password?: string }, @Req() req: Request) {
    await this.throttle(`login:${ipOf(req)}`, 300, 900);
    await this.throttle(`login:${String(body.email ?? "").trim().toLowerCase()}`, 10, 900);
    const session = await this.auth.login(body.email ?? "", body.password ?? "");
    const me = await this.auth.verify(session.token);
    await this.audit.write({ actor: me, action: "auth.login", ip: ipOf(req) }); // lịch sử đăng nhập (NFR08)
    return session;
  }

  /** Gửi link đặt lại mật khẩu */
  @Post("forgot")
  @HttpCode(200)
  async forgot(@Body() body: { email?: string }, @Req() req: Request) {
    await this.throttle(`forgot:${ipOf(req)}`, 60, 900);
    await this.throttle(`forgot:${String(body.email ?? "").trim().toLowerCase()}`, 3, 900);
    await this.auth.forgot(body.email ?? "");
    return { ok: true };
  }

  /** Đặt mật khẩu từ link email (mời / quên mật khẩu) → đăng nhập luôn */
  @Post("set-password")
  @HttpCode(200)
  async setPassword(@Body() body: { token?: string; password?: string }, @Req() req: Request) {
    await this.throttle(`setpw:${ipOf(req)}`, 60, 900);
    return this.auth.setPassword(body.token ?? "", body.password ?? "");
  }

  /** Đổi mật khẩu khi đang đăng nhập → trả phiên mới (phiên cũ hết hiệu lực) */
  @Post("change-password")
  @HttpCode(200)
  @UseGuards(AuthGuard)
  async changePassword(@Body() body: { current?: string; next?: string }, @CurrentUser() user: AuthUser, @Req() req: Request) {
    await this.throttle(`chpw:${user.id}`, 10, 900);
    const session = await this.auth.changePassword(user.id, body.current ?? "", body.next ?? "");
    await this.audit.write({ actor: user, action: "auth.change-password", ip: ipOf(req) });
    return session;
  }

  /** Người đang đăng nhập + các vai trò (để web quyết định hiện menu nào; quyền thật vẫn kiểm tra ở từng API) */
  @Get("me")
  @UseGuards(AuthGuard)
  async me(@CurrentUser() user: AuthUser) {
    const rows = await this.roles.find({ user_id: new Types.ObjectId(user.id) }, { role: 1, scope: 1, scope_id: 1 }).lean();
    const roles = rows.map((r) => ({ role: r.role, scope: r.scope, scope_id: r.scope_id ? String(r.scope_id) : null }));
    const names = roles.map((r) => r.role);
    // người được giao phụ trách 1 sự kiện cần vào khu quản trị dù chỉ là thành viên
    const [events, library] = await Promise.all([this.events.exists({ owner_id: new Types.ObjectId(user.id) }), this.library.canManage(user.id)]);
    return { ...user, roles, staff: !!events || names.some((r) => STAFF_ROLES.includes(r)), cms: cmsRoleOf(names) ?? null, owns_events: !!events, library };
  }
}
