import { LOCALES, type Locale } from "@clb/shared/domain/roles";

export { LOCALES, type Locale };
export const DEFAULT_LOCALE: Locale = "vi";
export const LOCALE_COOKIE = "luyt_locale";
export const isLocale = (v: unknown): v is Locale => (LOCALES as readonly unknown[]).includes(v);
export const localeNames: Record<Locale, string> = { vi: "Tiếng Việt", en: "English" };
/** Đường dẫn công khai kèm ngôn ngữ: href("/cau-lac-bo", "en") → "/en/cau-lac-bo" */
export const href = (path: string, locale: Locale) => `/${locale}${path === "/" ? "" : path}`;
