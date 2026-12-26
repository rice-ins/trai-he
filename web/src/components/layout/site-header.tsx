import Link from "next/link";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import { href, type Locale } from "@/i18n/config";
import type { SiteInfo } from "@/lib/content/get";
import type { NavLink } from "@/lib/nav";
import { Container } from "@/components/ui/container";
import { BrandMark } from "./brand-mark";
import { LanguageSwitch } from "./language-switch";
import { DesktopNav, MobileNav } from "./nav-links";

/** Thanh đầu trang: logo, menu, chọn ngôn ngữ, đăng nhập (SRS 4.3) */
export function SiteHeader({ locale, t, site, links }: { locale: Locale; t: Dictionary; site: SiteInfo; links: NavLink[] }) {
  const login = (
    <Link href="/login" className="inline-flex h-10 shrink-0 items-center rounded-full bg-gold-500 px-5 text-sm font-semibold whitespace-nowrap text-coal-950 hover:bg-gold-400">
      {t.nav.login}
    </Link>
  );
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white">
      <Container className="flex h-16 items-center gap-4">
        <Link href={href("/", locale)} className="flex min-w-0 items-center gap-2.5">
          {site.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={site.logo} alt="" className="h-9 w-auto shrink-0" />
          ) : (
            <BrandMark className="shrink-0" />
          )}
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-bold tracking-wide text-coal-900 uppercase">{pick(site.name, locale) || t.brand.name}</span>
            <span className="hidden truncate text-xs text-muted xl:block">{t.brand.club}</span>
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <DesktopNav links={links} />
          <div className="hidden items-center gap-3 lg:flex">
            <LanguageSwitch locale={locale} label={t.nav.language} />
            {login}
          </div>
          <MobileNav links={links} labels={{ open: t.nav.openMenu, close: t.nav.closeMenu, menu: t.nav.menu }}>
            <LanguageSwitch locale={locale} label={t.nav.language} />
            {login}
          </MobileNav>
        </div>
      </Container>
    </header>
  );
}
