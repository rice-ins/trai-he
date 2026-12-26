import type { Metadata } from "next";
import { LOCALES, type Locale } from "@/i18n/config";

/** Metadata của 1 trang công khai: tiêu đề, mô tả, địa chỉ chuẩn và bản ngôn ngữ còn lại (hreflang) */
export function pageMeta(locale: Locale, path: string, title: string, description?: string, image?: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: `/${locale}${path}`, languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}${path}`])) },
    openGraph: { title, description, url: `/${locale}${path}`, ...(image && { images: [image] }) },
  };
}
