import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getClubs } from "@/lib/clubs";
import { pageMeta } from "@/lib/seo";
import { Section } from "@/components/ui/section";
import { PageHero } from "@/components/layout/page-hero";
import { ClubBrowser } from "@/components/clubs/club-browser";
import { ClubCard } from "@/components/clubs/club-card";

export async function generateMetadata({ params }: PageProps<"/[locale]/cau-lac-bo">) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return pageMeta(locale, "/cau-lac-bo", t.clubs.title, t.clubs.lead);
}

/** Danh sách CLB (UI03, WEB04): thẻ CLB + lọc theo đang tuyển thành viên */
export default async function ClubsPage({ params }: PageProps<"/[locale]/cau-lac-bo">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const clubs = await getClubs();

  return (
    <main>
      <PageHero title={t.clubs.title} lead={t.clubs.lead} crumbLabel={t.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: t.nav.home }, { label: t.clubs.title }]} />
      <Section tone="sand">
        {clubs.length === 0 ? (
          <p className="rounded-card border border-dashed border-line bg-white p-8 text-muted">{t.clubs.empty}</p>
        ) : (
          <ClubBrowser
            labels={{ all: t.clubs.filterAll, recruiting: t.clubs.filterRecruiting, filter: t.clubs.title, noMatch: t.clubs.noMatch }}
            items={clubs.map((c) => ({ id: c.id, recruiting: c.status === "active" && c.recruiting, card: <ClubCard key={c.id} club={c} locale={locale} t={t} /> }))}
          />
        )}
      </Section>
    </main>
  );
}
