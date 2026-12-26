import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Star } from "lucide-react";
import { LIBRARY_KIND_LABELS, RIGHTS_LABELS } from "@clb/shared/domain/library";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { mineOrNull } from "@/lib/events";
import { getLibraryItem } from "@/lib/library";
import { pageMeta } from "@/lib/seo";
import { Container } from "@/components/ui/container";
import { PageHero } from "@/components/layout/page-hero";
import { outlineButton } from "@/components/account/form-bits";
import { BookCover } from "@/components/library/book-cover";
import { BorrowBox, ReviewForm } from "@/components/library/library-actions";

type Mine = { loan: { status: string; due_date: string } | null; review: { rating: number; body: string; status: string } | null; member: boolean; file_url: string };

export async function generateMetadata({ params }: PageProps<"/[locale]/thu-vien/[id]">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) return {};
  const i = await getLibraryItem(id);
  return i ? pageMeta(locale, `/thu-vien/${id}`, i.title, pick(i.intro, locale).slice(0, 160) || undefined, i.cover || undefined) : {};
}

/** Chi tiết sách / tài liệu: bài giới thiệu, mượn, tải (đúng quyền), đánh giá đã duyệt */
export default async function LibraryItemPage({ params }: PageProps<"/[locale]/thu-vien/[id]">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const [i, mine] = await Promise.all([getLibraryItem(id), mineOrNull<Mine>(`/api/me/library/items/${encodeURIComponent(id)}`)]);
  if (!i) notFound();
  const d = getDictionary(locale);
  const t = d.library;
  const base = `/${locale}/thu-vien`;
  const card = "rounded-card border border-line bg-white p-6 shadow-soft";
  const fileUrl = mine?.file_url || i.file_url;
  const intro = pick(i.intro, locale);
  const links = (param: string, list: string[]) =>
    list.map((x, n) => (
      <span key={x}>
        {n > 0 && ", "}
        <Link href={`${base}?${param}=${encodeURIComponent(x)}`} className="hover:underline">
          {x}
        </Link>
      </span>
    ));
  const rows: [string, React.ReactNode][] = [
    [t.author, i.authors.length ? links("tac-gia", i.authors) : ""], [t.category, i.category ? pick(i.category, locale) : ""], [t.topic, i.topics.length ? links("chu-de", i.topics) : ""],
    [t.publisher, i.publisher], [t.year, i.year ?? ""], ...(i.has_file ? ([[t.rights, RIGHTS_LABELS[i.rights][locale]], [t.source, i.rights_note]] as [string, React.ReactNode][]) : []),
  ];
  return (
    <main>
      <PageHero title={i.title} lead={i.authors.join(", ")} crumbLabel={d.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: d.nav.home }, { href: base, label: t.title }, { label: LIBRARY_KIND_LABELS[i.kind][locale] }]} />
      <div className="bg-sand">
        <Container className="grid gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:py-16">
          <div className="space-y-6">
            {intro && (
              <section className={card}>
                <p className="leading-relaxed whitespace-pre-line text-coal-700">{intro}</p>
              </section>
            )}
            <section className={card}>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-coal-900">
                {t.reviews}
                {i.rating.count > 0 && (
                  <span className="flex items-center gap-1 text-base font-normal text-muted">
                    <Star className="size-4 fill-gold-500 text-gold-500" aria-hidden /> {i.rating.average}/5 ({i.rating.count})
                  </span>
                )}
              </h2>
              {i.reviews.length === 0 ? (
                <p className="mt-3 text-muted">{t.noReviews}</p>
              ) : (
                <ul className="mt-4 divide-y divide-line">
                  {i.reviews.map((r) => (
                    <li key={r.id} className="py-4">
                      <p className="text-sm font-semibold text-coal-900">
                        {r.name} · {r.rating}/5
                      </p>
                      <p className="mt-1 leading-relaxed whitespace-pre-line text-coal-700">{r.body}</p>
                    </li>
                  ))}
                </ul>
              )}
              {mine?.member && (
                <div className="mt-6 border-t border-line pt-6">
                  <ReviewForm id={i.id} t={t} mine={mine.review} />
                </div>
              )}
            </section>
          </div>
          <aside className="space-y-6">
            <section className={card}>
              {i.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={i.cover} alt="" className="mx-auto mb-5 max-h-72 rounded-lg shadow-soft" />
              ) : (
                <BookCover title={i.title} author={i.authors.join(", ")} className="mx-auto mb-6 h-64 w-44 text-2xl" />
              )}
              <dl className="space-y-3 text-sm">
                {rows.filter(([, v]) => v !== "").map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-muted">{k}</dt>
                    <dd className="mt-0.5 font-semibold break-words text-coal-900">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
            {i.copies_total > 0 && (
              <section className={card}>
                <p className="mb-4 font-semibold text-coal-900">{t.copies.replace("{n}", String(i.copies_left)).replace("{total}", String(i.copies_total))}</p>
                <BorrowBox id={i.id} locale={locale} t={t} left={i.copies_left} loan={mine?.loan ?? null} signedIn={!!mine} />
              </section>
            )}
            {i.has_file && (
              <section className={card}>
                {fileUrl ? (
                  <a href={fileUrl} target="_blank" rel="noopener noreferrer" className={`${outlineButton} w-full gap-2`}>
                    <Download className="size-4" aria-hidden /> {t.download}
                  </a>
                ) : (
                  <p className="text-sm text-muted">
                    {t.membersDownload}{" "}
                    <Link href={`/${locale}/dang-nhap?next=${encodeURIComponent(`${base}/${i.id}`)}`} className="font-semibold text-coal-900 underline">
                      {d.nav.login}
                    </Link>
                  </p>
                )}
              </section>
            )}
          </aside>
        </Container>
      </div>
    </main>
  );
}
