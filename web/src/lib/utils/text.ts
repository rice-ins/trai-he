import { marked } from "marked";
import type { Locale } from "@/i18n/config";

/** Mỗi dòng 1 ý → danh sách (ô nhập nhiều dòng trong trang quản trị) */
export const lines = (s: string) => s.split(/\r?\n/).map((l) => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);

/** Các đoạn văn, cách nhau bằng dòng trống */
export const paragraphs = (s: string) => s.split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean);

/** "2026-12-26" → "26 tháng 12, 2026" / "December 26, 2026" */
export function formatDay(day: string, locale: Locale) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return day;
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}

/**
 * Markdown của bài viết → HTML. Thẻ HTML gõ thẳng trong bài (script, iframe…) hiện thành chữ thường, link javascript: bị vô hiệu
 * để bài viết không chạy được mã trên trang.
 */
export function markdownToHtml(md: string) {
  const html = marked.parse(md.replace(/</g, "&lt;"), { async: false, gfm: true, breaks: true });
  return html.replace(/(href|src)="\s*(javascript|data|vbscript):[^"]*"/gi, '$1="#"');
}

/** Đường dẫn nhập trong trang quản trị: "/cau-lac-bo" → kèm ngôn ngữ; link ngoài giữ nguyên */
export const localHref = (h: string, locale: Locale) => (h.startsWith("/") ? `/${locale}${h === "/" ? "" : h}` : h);
export const isExternal = (h: string) => /^https?:\/\//.test(h);
