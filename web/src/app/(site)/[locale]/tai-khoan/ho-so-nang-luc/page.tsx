import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { api } from "@/quan-tri/lib/api";
import type { Portfolio } from "@/lib/account/portfolio";
import { getMe } from "@/lib/account/session";
import { outlineButton } from "@/components/account/form-bits";
import { PortfolioManager } from "@/components/portfolio/portfolio-manager";

/** Hồ sơ năng lực của tôi (UI14) */
export default async function PortfolioPage({ params }: PageProps<"/[locale]/tai-khoan/ho-so-nang-luc">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).portfolio;
  if (!(await getMe(locale))) return null;
  const data = await api<Portfolio>("/api/me/portfolio");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-coal-900">{t.title}</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">{t.private}</p>
        </div>
        <Link href={`/${locale}/tai-khoan/ho-so-nang-luc/in`} className={outlineButton}>
          {t.print}
        </Link>
      </div>
      <PortfolioManager data={data} locale={locale} t={t} />
    </div>
  );
}
