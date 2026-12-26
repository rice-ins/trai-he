import { Body, Controller, Get, HttpCode, HttpException, Post, Req, UseGuards } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Request } from "express";
import { Types, type Model } from "mongoose";
import { cmsRoleOf, STAFF_ROLES, type Role } from "@clb/shared/domain/roles";
import { clientIp } from "../common/util";
import { M } from "../db/schemas";
import { RateLimitService } from "../common/rate-limit.service";
import { AuthGuard, CurrentUser } from "./auth.guard";
import { AuthService, type AuthUser } from "./auth.service";

const ipOf = (req: Request) => clientIp(req);

@Controller("api/auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limits: RateLimitService,
    @InjectModel(M.RoleAssignment) private readonly roles: Model<{ role: Role; scope: string; scope_id: Types.ObjectId | null }>,
  ) {}

  private async throttle(key: string, max: number, seconds: number) {
    if (!(await this.limits.hit(key, max, seconds))) throw new HttpException("Thử quá nhiều lần, vui lòng đợi vài phút.", 429);
  }

  /** Đăng nhập email + mật khẩu → { token, max_age } (Next.js lưu token vào cookie httpOnly) */
  @Post("login")
  @HttpCode(200)
  async login(@Body() body: { email?: string; password?: string }, @Req() req: Request) {
    await this.throttle(`login:${ipOf(req)}`, 20, 900);
    await this.throttle(`login:${String(body.email ?? "").toLowerCase()}`, 10, 900);
    return this.auth.login(body.email ?? "", body.password ?? "");
  }

  /** Gửi link đặt lại mật khẩu */
  @Post("forgot")
  @HttpCode(200)
  async forgot(@Body() body: { email?: string }, @Req() req: Request) {
    await this.throttle(`forgot:${ipOf(req)}`, 5, 900);
    await this.auth.forgot(body.email ?? "");
    return { ok: true };
  }

  /** Đặt mật khẩu từ link email (mời / quên mật khẩu) → đăng nhập luôn */
  @Post("set-password")
  @HttpCode(200)
  async setPassword(@Body() body: { token?: string; password?: string }, @Req() req: Request) {
    await this.throttle(`setpw:${ipOf(req)}`, 10, 900);
    return this.auth.setPassword(body.token ?? "", body.password ?? "");
  }

  /** Người đang đăng nhập + các vai trò (để web quyết định hiện menu nào; quyền thật vẫn kiểm tra ở từng API) */
  @Get("me")
  @UseGuards(AuthGuard)
  async me(@CurrentUser() user: AuthUser) {
    const rows = await this.roles.find({ user_id: new Types.ObjectId(user.id) }, { role: 1, scope: 1, scope_id: 1 }).lean();
    const roles = rows.map((r) => ({ role: r.role, scope: r.scope, scope_id: r.scope_id ? String(r.scope_id) : null }));
    const names = roles.map((r) => r.role);
    return { ...user, roles, staff: names.some((r) => STAFF_ROLES.includes(r)), cms: cmsRoleOf(names) ?? null };
  }
}
