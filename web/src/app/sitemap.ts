import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";
import { getClubs } from "@/lib/clubs";
import { getNews } from "@/lib/content/get";
import { getEvents } from "@/lib/events";
import { getProjects } from "@/lib/projects";
import { siteUrl } from "@/lib/utils/site-url";

/** Các trang công khai, mỗi trang 2 ngôn ngữ (kèm hreflang). Thêm đường dẫn mới vào đây khi có trang mới */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [clubs, news, projects, events] = await Promise.all([getClubs(), getNews(), getProjects(), getEvents()]);
  const paths = ["", "/gioi-thieu", "/cau-lac-bo", "/du-an", "/su-kien", "/thu-vien", "/tin-tuc", "/doi-tac", "/lien-he", "/chinh-sach", ...clubs.map((c) => `/cau-lac-bo/${c.slug}`), ...news.map((n) => `/tin-tuc/${n.slug}`), ...projects.map((p) => `/du-an/${p.project_code.toLowerCase()}`), ...events.map((e) => `/su-kien/${e.event_code.toLowerCase()}`)];
  return paths.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${siteUrl}/${locale}${path}`,
      changeFrequency: "weekly" as const,
      alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${siteUrl}/${l}${path}`])) },
    })),
  );
}
