import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";
import { getClubs } from "@/lib/clubs";
import { getNews } from "@/lib/content/get";
import { siteUrl } from "@/lib/utils/site-url";

/** Các trang công khai, mỗi trang 2 ngôn ngữ (kèm hreflang). Thêm đường dẫn mới vào đây khi có trang mới */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [clubs, news] = await Promise.all([getClubs(), getNews()]);
  const paths = ["", "/gioi-thieu", "/cau-lac-bo", "/tin-tuc", "/doi-tac", "/lien-he", ...clubs.map((c) => `/cau-lac-bo/${c.slug}`), ...news.map((n) => `/tin-tuc/${n.slug}`)];
  return paths.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${siteUrl}/${locale}${path}`,
      changeFrequency: "weekly" as const,
      alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${siteUrl}/${l}${path}`])) },
    })),
  );
}
