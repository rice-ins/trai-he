import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { Container } from "@/components/ui/container";
import { PageHero } from "@/components/layout/page-hero";
import { ReportForm } from "@/components/contact/report-form";

export const metadata = { robots: { index: false } };

/** Báo cáo nội dung không phù hợp, sự cố, khiếu nại, yêu cầu dữ liệu cá nhân (SRS phần 7) */
export default async function ReportPage({ params, searchParams }: PageProps<"/[locale]/bao-cao">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = getDictionary(locale);
  const page = (await searchParams).trang;
  return (
    <main>
      <PageHero title={d.report.title} lead={d.report.lead} crumbLabel={d.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: d.nav.home }, { label: d.report.title }]} />
      <div className="bg-sand">
        <Container className="max-w-2xl py-14">
          <ReportForm t={d.report} page={typeof page === "string" ? page.slice(0, 500) : ""} />
        </Container>
      </div>
    </main>
  );
}
