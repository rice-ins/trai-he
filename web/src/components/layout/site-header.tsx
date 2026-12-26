import Link from "next/link";
import type { Dictionary } from "@/i18n";
import { href, type Locale } from "@/i18n/config";
import { Container } from "@/components/ui/container";
import { BrandMark } from "./brand-mark";
import { LanguageSwitch } from "./language-switch";

/** Thanh đầu trang: logo, menu, chọn ngôn ngữ, đăng nhập (SRS 4.3). Menu đầy đủ theo sitemap thêm ở Đợt 1 khi có các trang */
export function SiteHeader({ locale, t }: { locale: Locale; t: Dictionary }) {
  const links = [
    { href: href("/", locale), label: t.nav.home },
    { href: `${href("/", locale)}#clubs`, label: t.nav.clubs },
    { href: `${href("/", locale)}#sponsor`, label: t.sponsor.label },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
      <Container className="flex h-16 items-center gap-6">
        <Link href={href("/", locale)} className="flex min-w-0 items-center gap-2.5">
          <BrandMark />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-bold tracking-wide text-coal-900 uppercase">{t.brand.name}</span>
            <span className="hidden truncate text-xs text-muted sm:block">{t.brand.club}</span>
          </span>
        </Link>
        <nav aria-label="Menu" className="ml-auto hidden items-center gap-6 text-sm font-medium text-coal-700 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-coal-950">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 md:ml-0">
          <LanguageSwitch locale={locale} label={t.nav.language} />
          <Link href="/login" className="inline-flex h-9 shrink-0 items-center rounded-full bg-gold-500 px-4 whitespace-nowrap text-sm font-semibold text-coal-950 hover:bg-gold-400">
            {t.nav.login}
          </Link>
        </div>
      </Container>
    </header>
  );
}
