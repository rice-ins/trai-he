import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from "@/i18n/config";

const SESSION_COOKIE = "luyt_token";

/**
 * 1. Trang công khai luôn có ngôn ngữ ở đầu đường dẫn (/vi/..., /en/...). Thiếu → chuyển tới ngôn ngữ đã chọn lần trước
 *    (cookie), không có thì theo trình duyệt, mặc định tiếng Việt.
 * 2. Khu quản trị (/admin) và khu thành viên (/<ngôn ngữ>/tai-khoan): chưa có phiên đăng nhập → trang đăng nhập.
 *    (Chỉ xem có cookie hay không; API kiểm tra phiên và quyền thật ở mỗi request.)
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const first = pathname.split("/")[1];
  const signedIn = !!request.cookies.get(SESSION_COOKIE)?.value;

  if (first === "admin") {
    if (signedIn) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (first === "login" || first === "dat-mat-khau") return NextResponse.next();

  if (!isLocale(first)) {
    const saved = request.cookies.get(LOCALE_COOKIE)?.value;
    const browser = request.headers.get("accept-language")?.toLowerCase().startsWith("en") ? "en" : DEFAULT_LOCALE;
    const url = request.nextUrl.clone();
    url.pathname = `/${isLocale(saved) ? saved : browser}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  if (pathname.split("/")[2] === "tai-khoan" && !signedIn) {
    const url = request.nextUrl.clone();
    url.pathname = `/${first}/dang-nhap`;
    url.search = "";
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

/** Bỏ qua API, file tĩnh, file của Next, và mọi đường dẫn có đuôi file (ảnh, robots.txt, sitemap.xml…) */
export const config = { matcher: ["/((?!api/|files/|_next/|.*\\.[a-zA-Z0-9]+$).*)"] };
