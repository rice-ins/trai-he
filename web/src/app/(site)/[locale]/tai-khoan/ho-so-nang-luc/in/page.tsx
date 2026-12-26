import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { api } from "@/quan-tri/lib/api";
import type { Portfolio } from "@/lib/account/portfolio";
import { getMe } from "@/lib/account/session";
import { primaryButton } from "@/components/account/form-bits";
import { PortfolioSheet } from "@/components/portfolio/portfolio-sheet";
import { PrintButton } from "@/components/portfolio/print-button";

/** Bản in / PDF của chính mình: mọi nội dung trừ nháp và mục bị trả lại */
export default async function PortfolioPrintPage({ params }: PageProps<"/[locale]/tai-khoan/ho-so-nang-luc/in">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = getDictionary(locale);
  const me = await getMe(locale);
  if (!me) return null;
  const data = await api<Portfolio>("/api/me/portfolio");
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <p className="max-w-md text-sm text-muted">{d.portfolio.printAll}</p>
        <PrintButton label={d.portfolio.print} className={primaryButton} />
      </div>
      <PortfolioSheet
        locale={locale}
        t={d.portfolio}
        brand={d.brand.name}
        data={{ full_name: me.profile.full_name, school: me.profile.school, bio: me.profile.bio, clubs: data.clubs.map((c) => c.name), items: data.items.filter((i) => i.shareable).map((i) => ({ ...i, club: i.club?.name ?? null, verified: i.status === "verified" })) }}
      />
    </div>
  );
}
