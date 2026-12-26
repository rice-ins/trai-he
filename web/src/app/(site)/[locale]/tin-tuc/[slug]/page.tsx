import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getNews } from "@/lib/content/get";
import { pageMeta } from "@/lib/seo";
import { formatDay, markdownToHtml } from "@/lib/utils/text";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { NewsCard } from "@/components/news/news-card";

export async function generateMetadata({ params }: PageProps<"/[locale]/tin-tuc/[slug]">) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const item = (await getNews()).find((n) => n.slug === slug);
  if (!item) return {};
  return pageMeta(locale, `/tin-tuc/${slug}`, pick(item.title, locale), pick(item.summary, locale) || undefined, item.cover || undefined);
}

/** Một bài tin tức. Bài chưa có bản tiếng Anh thì trang /en hiện bản tiếng Việt kèm ghi chú */
export default async function NewsArticlePage({ params }: PageProps<"/[locale]/tin-tuc/[slug]">) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const all = await getNews();
  const item = all.find((n) => n.slug === slug);
  if (!item) notFound();
  const fallback = locale === "en" && !item.body.en && !!item.body.vi;
  const body = pick(item.body, locale);
  const others = all.filter((n) => n.slug !== slug).slice(0, 3);

  return (
    <main>
      <article>
        <Container className="max-w-3xl py-12 md:py-16">
          <Link href={`/${locale}/tin-tuc`} className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-coal-900">
            <ChevronLeft className="size-4" aria-hidden /> {t.news.title}
          </Link>
          <p className="mt-6 text-xs font-semibold tracking-wide text-gold-600 uppercase">
            {t.news.kinds[item.kind] ?? item.kind}
            <span className="mx-2 text-coal-300">·</span>
            <time dateTime={item.date} className="font-medium tracking-normal text-muted normal-case">
              {formatDay(item.date, locale)}
            </time>
          </p>
          <h1 className="mt-3 text-3xl leading-tight font-semibold text-coal-900 md:text-5xl">{pick(item.title, locale)}</h1>
          {pick(item.summary, locale) && <p className="mt-5 text-xl leading-relaxed text-coal-700">{pick(item.summary, locale)}</p>}
          {item.cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.cover} alt="" className="mt-8 aspect-[16/9] w-full rounded-card object-cover" />
          )}
          {fallback && t.news.onlyVi && <p className="mt-8 rounded-xl bg-sand px-4 py-3 text-sm text-coal-700">{t.news.onlyVi}</p>}
          {body && <div lang={fallback ? "vi" : undefined} className="prose-article mt-8" dangerouslySetInnerHTML={{ __html: markdownToHtml(body) }} />}
        </Container>
      </article>

      {others.length > 0 && (
        <Section tone="sand" className="py-16 md:py-20">
          <SectionHeading title={t.news.related} />
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {others.map((n) => (
              <NewsCard key={n.slug} item={n} locale={locale} t={t} />
            ))}
          </ul>
        </Section>
      )}
    </main>
  );
}
