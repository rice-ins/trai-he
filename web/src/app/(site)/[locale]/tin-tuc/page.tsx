import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getNews } from "@/lib/content/get";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils/cn";
import { Section } from "@/components/ui/section";
import { PageHero } from "@/components/layout/page-hero";
import { NewsCard } from "@/components/news/news-card";

export async function generateMetadata({ params }: PageProps<"/[locale]/tin-tuc">) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return pageMeta(locale, "/tin-tuc", t.news.title, t.news.lead);
}

/** Tin tức (WEB09): tin hoạt động, thông báo, câu chuyện thành viên — lọc theo loại bằng ?loai= */
export default async function NewsPage({ params, searchParams }: PageProps<"/[locale]/tin-tuc">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const kind = (await searchParams).loai;
  const all = await getNews();
  const kinds = Object.keys(t.news.kinds).filter((k) => all.some((n) => n.kind === k));
  const active = typeof kind === "string" && kinds.includes(kind) ? kind : "";
  const shown = active ? all.filter((n) => n.kind === active) : all;
  const base = `/${locale}/tin-tuc`;
  const pill = (on: boolean) => cn("inline-flex shrink-0 items-center rounded-full border px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors", on ? "border-gold-500 bg-gold-500 text-coal-950" : "border-line bg-white text-coal-800 hover:border-coal-300");

  return (
    <main>
      <PageHero title={t.news.title} lead={t.news.lead} crumbLabel={t.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: t.nav.home }, { label: t.news.title }]} />
      <Section tone="sand">
        {all.length === 0 ? (
          <p className="rounded-card border border-dashed border-line bg-white p-8 text-muted">{t.news.empty}</p>
        ) : (
          <>
            {kinds.length > 1 && (
              <nav aria-label={t.news.title} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                <Link href={base} aria-current={!active ? "page" : undefined} className={pill(!active)}>
                  {t.common.all}
                </Link>
                {kinds.map((k) => (
                  <Link key={k} href={`${base}?loai=${k}`} aria-current={active === k ? "page" : undefined} className={pill(active === k)}>
                    {t.news.kinds[k]}
                  </Link>
                ))}
              </nav>
            )}
            <ul className={cn("grid gap-6 md:grid-cols-2 lg:grid-cols-3", kinds.length > 1 && "mt-8")}>
              {shown.map((n) => (
                <NewsCard key={n.slug} item={n} locale={locale} t={t} />
              ))}
            </ul>
          </>
        )}
      </Section>
    </main>
  );
}
