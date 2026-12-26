import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";
import { siteUrl } from "@/lib/utils/site-url";

/** Các trang công khai, mỗi trang 2 ngôn ngữ. Thêm đường dẫn mới vào PATHS khi có trang mới */
const PATHS = [""];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${siteUrl}/${locale}${path}`,
      changeFrequency: "weekly" as const,
      alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${siteUrl}/${l}${path}`])) },
    })),
  );
}
