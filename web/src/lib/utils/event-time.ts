import type { Locale } from "@/i18n/config";

const TZ = "Asia/Ho_Chi_Minh";
const lang = (l: Locale) => (l === "vi" ? "vi-VN" : "en-GB");
/** "Thứ Bảy, 20 thg 1, 2027, 08:00" theo giờ Việt Nam */
export const dateTime = (d: string, l: Locale) => new Intl.DateTimeFormat(lang(l), { weekday: "long", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(d));
export const timeOnly = (d: string, l: Locale) => new Intl.DateTimeFormat(lang(l), { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(d));
/** YYYY-MM-DD theo giờ Việt Nam */
export const vnDay = (d: string | Date) => new Date(new Date(d).getTime() + 7 * 3600_000).toISOString().slice(0, 10);
/** Khoảng thời gian: cùng ngày thì chỉ ghi giờ kết thúc */
export const range = (a: string, b: string, l: Locale) => (vnDay(a) === vnDay(b) ? `${dateTime(a, l)} – ${timeOnly(b, l)}` : `${dateTime(a, l)} – ${dateTime(b, l)}`);
