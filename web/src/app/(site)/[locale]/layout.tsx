import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale, LOCALES } from "@/i18n/config";
import { getSite, getSponsor } from "@/lib/content/get";
import { mainNav } from "@/lib/nav";
import { siteUrl } from "@/lib/utils/site-url";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { bodyFont, displayFont } from "../../fonts";
import "../../globals.css";

export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${t.brand.name} | ${t.brand.club}`, template: `%s | ${t.brand.name}` },
    description: t.home.intro,
    openGraph: { siteName: t.brand.name, locale: locale === "vi" ? "vi_VN" : "en_US", type: "website" },
  };
}

/** Khung chung của website công khai, theo ngôn ngữ ở đầu đường dẫn (/vi, /en) */
export default async function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [site, sponsor] = await Promise.all([getSite(), getSponsor()]);
  const links = mainNav(site, locale, t);
  return (
    <html lang={locale} className={`${bodyFont.variable} ${displayFont.variable}`}>
      <body className="flex min-h-svh flex-col">
        <SiteHeader locale={locale} t={t} site={site} links={links} />
        <div className="flex-1">{children}</div>
        <SiteFooter locale={locale} t={t} site={site} sponsor={sponsor} links={links} />
      </body>
    </html>
  );
}
