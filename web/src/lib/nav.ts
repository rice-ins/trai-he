import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import { href, type Locale } from "@/i18n/config";
import type { SiteInfo } from "@/lib/content/get";
import { localHref } from "@/lib/utils/text";

export type NavLink = { href: string; label: string };

/** Menu chính: lấy từ trang quản trị (Thông tin chung → Menu chính); chưa nhập thì dùng menu mặc định theo sitemap */
export function mainNav(site: SiteInfo, locale: Locale, d: Dictionary): NavLink[] {
  if (site.menu.length) return site.menu.map((m) => ({ href: localHref(m.href, locale), label: pick(m.label, locale) }));
  return [
    { href: href("/gioi-thieu", locale), label: d.nav.about },
    { href: href("/cau-lac-bo", locale), label: d.nav.clubs },
    { href: href("/du-an", locale), label: d.nav.projects },
    { href: href("/su-kien", locale), label: d.nav.events },
    { href: href("/thu-vien", locale), label: d.nav.library },
    { href: href("/tin-tuc", locale), label: d.nav.news },
    { href: href("/doi-tac", locale), label: d.nav.partners },
    { href: href("/lien-he", locale), label: d.nav.contact },
  ];
}
