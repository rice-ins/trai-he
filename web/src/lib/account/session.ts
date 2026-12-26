import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/quan-tri/lib/api";
import type { Locale } from "@/i18n/config";
import type { Me } from "./types";

/**
 * Dữ liệu của chính người đang đăng nhập (khu thành viên). Chưa đăng nhập / phiên hết hạn → trang đăng nhập đúng ngôn ngữ.
 * Tài khoản không có hồ sơ thành viên (vd tài khoản chỉ để quản trị) → null.
 */
export const getMe = cache(async (locale: Locale): Promise<Me | null> => {
  try {
    return await api<Me>("/api/me");
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect(`/${locale}/dang-nhap`);
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
});
