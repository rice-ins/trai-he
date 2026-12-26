import Link from "next/link";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { SiteInfo, Sponsor } from "@/lib/content/get";
import type { NavLink } from "@/lib/nav";
import { isExternal, localHref } from "@/lib/utils/text";
import { ReportLink } from "./report-link";
import { Container } from "@/components/ui/container";
import { BrandMark } from "./brand-mark";

/** Cuối trang: thông tin câu lạc bộ, liên hệ, đơn vị bảo trợ, chính sách (SRS 4.3) */
export function SiteFooter({ locale, t, site, sponsor, links }: { locale: Locale; t: Dictionary; site: SiteInfo; sponsor: Sponsor; links: NavLink[] }) {
  const tagline = pick(site.tagline, locale) || t.brand.tagline.join(" ");
  const address = pick(site.address, locale);
  const hasContact = site.email || site.phone || address;
  return (
    <footer className="print:hidden bg-coal-950 py-14 text-coal-100">
      <Container className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-md">
          <div className="flex items-center gap-2.5">
            <BrandMark className="rounded-[10px] ring-1 ring-white/15" />
            <span className="text-sm font-bold tracking-wide text-white uppercase">{pick(site.name, locale) || t.brand.name}</span>
          </div>
          <p className="mt-3 text-sm text-coal-300">{t.brand.club}</p>
          <p className="mt-1 text-sm text-gold-400">{tagline}</p>
          <p className="mt-6 text-xs font-semibold tracking-[0.16em] text-coal-300 uppercase">{t.sponsor.label}</p>
          <p className="mt-1 text-sm text-white">{pick(sponsor.name, locale) || t.sponsor.name}</p>
        </div>

        <nav aria-label={t.footer.explore}>
          <p className="text-sm font-semibold text-white">{t.footer.explore}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-coal-300 hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="text-sm">
          <p className="font-semibold text-white">{t.footer.contact}</p>
          {hasContact ? (
            <ul className="mt-3 space-y-2 text-coal-300">
              {site.email && (
                <li>
                  <a href={`mailto:${site.email}`} className="hover:text-white">
                    {site.email}
                  </a>
                </li>
              )}
              {site.phone && (
                <li>
                  <a href={`tel:${site.phone.replace(/[^+\d]/g, "")}`} className="hover:text-white">
                    {site.phone}
                  </a>
                </li>
              )}
              {address && <li>{address}</li>}
            </ul>
          ) : (
            <p className="mt-3">
              <Link href={`/${locale}/lien-he`} className="text-coal-300 hover:text-white">
                {t.contact.send}
              </Link>
            </p>
          )}
          {site.socials.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
              {site.socials.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-coal-300 underline hover:text-white">
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>

      <Container className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-coal-300 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {pick(site.name, locale) || t.brand.name}. {pick(site.footerNote, locale) || t.footer.rights}
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          <li>
            <Link href={`/${locale}/chinh-sach`} className="hover:text-white">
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
                    <a href={to} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                      {pick(l.label, locale)}
                    </a>
                  ) : (
                    <Link href={to} className="hover:text-white">
                      {pick(l.label, locale)}
                    </Link>
                  )}
                </li>
              );
            })}
        </ul>
      </Container>
    </footer>
  );
}
