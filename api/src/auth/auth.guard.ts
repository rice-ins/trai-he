import { createParamDecorator, ForbiddenException, Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";
import { env, SESSION_COOKIE } from "../env";
import { AuthService, type AuthUser } from "./auth.service";

type AuthedRequest = Request & { user?: AuthUser };

function cookie(req: Request, name: string) {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return "";
}

/**
 * Bắt buộc đăng nhập. Nhận phiên từ:
 * - header Authorization: Bearer … (server Next.js gọi sang), hoặc
 * - cookie luyt_token (trình duyệt tải file lên qua rewrite /api/* của Next.js).
 * Gửi bằng cookie mà đổi dữ liệu thì Origin phải là trang quản trị (chống CSRF, thêm cho SameSite=Lax).
 */
async function authenticate(auth: AuthService, ctx: ExecutionContext, cookieName: string) {
  const req = ctx.switchToHttp().getRequest<AuthedRequest>();
  const bearer = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  const token = bearer || cookie(req, cookieName);
  if (!token) throw new UnauthorizedException("Chưa đăng nhập");
  if (!bearer && req.method !== "GET") {
    const origin = req.headers.origin;
    if (origin && origin !== new URL(env.appUrl).origin) throw new ForbiddenException("Không được phép");
  }
  req.user = await auth.verify(token);
  return req.user;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(ctx: ExecutionContext) {
    await authenticate(this.auth, ctx, SESSION_COOKIE);
    return true;
  }
}

/** Người đang đăng nhập (dùng sau AuthGuard) */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<AuthedRequest>().user!);
