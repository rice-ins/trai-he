import Link from "next/link";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { Club } from "@/lib/clubs";
import type { SiteInfo, Sponsor } from "@/lib/content/get";
import type { NavLink } from "@/lib/nav";
import { isExternal, localHref } from "@/lib/utils/text";
import { ReportLink } from "./report-link";
import { Container } from "@/components/ui/container";
import { BrandMark } from "./brand-mark";

/** Cuối trang: thông tin câu lạc bộ, liên hệ, đơn vị bảo trợ, chính sách (SRS 4.3) */
export function SiteFooter({ locale, t, site, sponsor, links, clubs }: { clubs: Club[]; locale: Locale; t: Dictionary; site: SiteInfo; sponsor: Sponsor; links: NavLink[] }) {
  const tagline = pick(site.tagline, locale) || t.brand.tagline.join(" ");
  const address = pick(site.address, locale);
  const hasContact = site.email || site.phone || address;
  return (
    <footer className="print:hidden border-t-4 border-gold-500 bg-paper pt-14 text-coal-700">
      <Container className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.8fr_1.3fr_1fr_1.1fr]">
        <div className="max-w-md">
          <div className="flex items-center gap-2.5">
            <BrandMark className="size-14 shrink-0" />
            <span className="text-sm font-bold tracking-wide text-coal-900 uppercase">{pick(site.name, locale) || t.brand.name}</span>
          </div>
          <p className="mt-3 text-sm text-coal-700">{t.brand.club}</p>
          <p className="mt-1 text-sm font-medium text-gold-600">{tagline}</p>
          <p className="mt-6 text-xs font-semibold tracking-[0.16em] text-coal-700 uppercase">{t.sponsor.label}</p>
          <p className="mt-1 text-sm text-coal-900">{pick(sponsor.name, locale) || t.sponsor.name}</p>
        </div>

        <nav aria-label={t.footer.explore}>
          <p className="text-sm font-semibold text-coal-900">{t.footer.explore}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-coal-700 hover:text-coal-950 hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {[
          { title: t.footer.clubs, items: clubs.map((c) => ({ href: `/${locale}/cau-lac-bo/${c.slug}`, label: pick(c.name, locale) })) },
          { title: t.footer.members, items: [{ href: `/${locale}/dang-ky`, label: t.nav.register }, { href: `/${locale}/dang-nhap`, label: t.nav.login }, { href: `/${locale}/tai-khoan/ho-so-nang-luc`, label: t.portfolio.title }] },
        ]
          .filter((g) => g.items.length)
          .map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <p className="text-sm font-semibold text-coal-900">{g.title}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {g.items.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-coal-700 hover:text-coal-950 hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

        <div className="text-sm">
          <p className="font-semibold text-coal-900">{t.footer.contact}</p>
          {hasContact ? (
            <ul className="mt-3 space-y-2 text-coal-700">
              {site.email && (
                <li>
                  <a href={`mailto:${site.email}`} className="hover:text-coal-950 hover:underline">
                    {site.email}
                  </a>
                </li>
              )}
              {site.phone && (
                <li>
                  <a href={`tel:${site.phone.replace(/[^+\d]/g, "")}`} className="hover:text-coal-950 hover:underline">
                    {site.phone}
                  </a>
                </li>
              )}
              {address && <li>{address}</li>}
            </ul>
          ) : (
            <p className="mt-3">
              <Link href={`/${locale}/lien-he`} className="text-coal-700 hover:text-coal-950 hover:underline">
                {t.contact.send}
              </Link>
            </p>
          )}
          {site.socials.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
              {site.socials.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-coal-700 underline hover:text-coal-950 hover:underline">
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>

      <div className="mt-14 bg-riva-600 text-white">
        <Container className="flex flex-col gap-3 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {pick(site.name, locale) || t.brand.name}. {pick(site.footerNote, locale) || t.footer.rights}
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            <li>
              <Link href={`/${locale}/chinh-sach`} className="hover:text-coal-950 hover:underline">
                {t.policy.title}
              </Link>
            </li>
            <li>
              <ReportLink locale={locale} label={t.report.link} />
            </li>
              {site.policyLinks.map((l) => {
                const to = localHref(l.href, locale);
                return (
                  <li key={l.href}>
                    {isExternal(to) ? (
                      <a href={to} target="_blank" rel="noopener noreferrer" className="hover:text-coal-950 hover:underline">
                        {pick(l.label, locale)}
                      </a>
                    ) : (
                      <Link href={to} className="hover:text-coal-950 hover:underline">
                        {pick(l.label, locale)}
                      </Link>
                    )}
                  </li>
                );
              })}
          </ul>
        </Container>
      </div>
    </footer>
  );
}
