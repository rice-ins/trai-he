import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale, LOCALES } from "@/i18n/config";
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
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])) },
    openGraph: { siteName: t.brand.name, locale: locale === "vi" ? "vi_VN" : "en_US", type: "website" },
  };
}

/** Khung chung của website công khai, theo ngôn ngữ ở đầu đường dẫn (/vi, /en) */
export default async function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  return (
    <html lang={locale} className={`${bodyFont.variable} ${displayFont.variable}`}>
      <body className="flex min-h-svh flex-col">
        <SiteHeader locale={locale} t={t} />
        <div className="flex-1">{children}</div>
        <SiteFooter t={t} />
      </body>
    </html>
  );
}
