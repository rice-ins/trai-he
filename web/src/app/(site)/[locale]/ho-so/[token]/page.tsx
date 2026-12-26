import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import type { SharedPortfolio } from "@/lib/account/portfolio";
import { backendUrl } from "@/lib/content/load-bundle";
import { Container } from "@/components/ui/container";
import { PortfolioSheet } from "@/components/portfolio/portfolio-sheet";

/** Không cho máy tìm kiếm lưu trang hồ sơ của học sinh, không gửi địa chỉ có mã sang trang khác */
export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" as const };

/** Hồ sơ năng lực chia sẻ bằng link. Tắt chia sẻ / đổi link → 404 ngay */
export default async function SharedPortfolioPage({ params }: PageProps<"/[locale]/ho-so/[token]">) {
  const { locale, token } = await params;
  if (!isLocale(locale)) notFound();
  const res = await fetch(`${backendUrl()}/api/v1/portfolio/${encodeURIComponent(token)}`, { cache: "no-store" }).catch(() => null);
  if (!res?.ok) notFound();
  const data = (await res.json()) as SharedPortfolio;
  const d = getDictionary(locale);
  return (
    <main className="bg-sand">
      <Container className="max-w-4xl space-y-5 py-12">
        <PortfolioSheet data={data} locale={locale} t={d.portfolio} brand={d.brand.name} />
        {data.items.length === 0 && <p className="text-muted">{d.portfolio.noPublic}</p>}
        <p className="text-sm text-muted">{d.portfolio.sharedNote}</p>
      </Container>
    </main>
  );
}
