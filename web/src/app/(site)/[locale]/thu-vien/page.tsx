import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, FileText, Search, Star } from "lucide-react";
import { LIBRARY_KIND_LABELS, LIBRARY_KINDS } from "@clb/shared/domain/library";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { searchLibrary } from "@/lib/library";
import { pageMeta } from "@/lib/seo";
import { Section } from "@/components/ui/section";
import { PageHero } from "@/components/layout/page-hero";
import { inputClass, primaryButton } from "@/components/account/form-bits";

export async function generateMetadata({ params }: PageProps<"/[locale]/thu-vien">) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale).library;
  return pageMeta(locale, "/thu-vien", t.title, t.lead);
}

/** Thư viện mở (UI09): tìm không dấu theo tên, tác giả, chủ đề; lọc theo loại, thể loại */
export default async function LibraryPage({ params, searchParams }: PageProps<"/[locale]/thu-vien">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = getDictionary(locale);
  const t = d.library;
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const f = { q: one("q"), kind: one("loai"), category: one("the-loai"), topic: one("chu-de"), author: one("tac-gia") };
  const data = await searchLibrary({ ...f, page: one("trang") });
  const filtered = Object.values(f).some(Boolean);
  const base = `/${locale}/thu-vien`;
  const pageLink = (n: number) => `${base}?${new URLSearchParams(Object.entries({ q: f.q, loai: f.kind, "the-loai": f.category, "chu-de": f.topic, "tac-gia": f.author, trang: String(n) }).filter(([, v]) => v))}`;

  return (
    <main>
      <PageHero title={t.title} lead={t.lead} crumbLabel={d.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: d.nav.home }, { label: t.title }]} />
      <Section tone="sand">
        <form className="grid gap-3 rounded-card border border-line bg-white p-5 shadow-soft md:grid-cols-[minmax(0,2fr)_1fr_1fr_auto]">
          <label className="relative block">
            <span className="sr-only">{t.search}</span>
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input name="q" defaultValue={f.q} placeholder={t.search} className={`${inputClass} pl-10`} />
          </label>
          <select name="loai" defaultValue={f.kind} aria-label={t.allKinds} className={inputClass}>
            <option value="">{t.allKinds}</option>
            {LIBRARY_KINDS.map((k) => (
              <option key={k} value={k}>
                {LIBRARY_KIND_LABELS[k][locale]}
              </option>
            ))}
          </select>
          <select name="the-loai" defaultValue={f.category} aria-label={t.category} className={inputClass}>
            <option value="">{t.allCategories}</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {pick(c.name, locale)}
              </option>
            ))}
          </select>
          <button className={primaryButton}>{t.find}</button>
        </form>
        {(filtered || data.topics.length > 0) && (
          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            {filtered && (
              <>
                <span className="text-coal-800">
                  {data.total} {t.results}
                  {f.topic && ` · ${t.topic}: ${f.topic}`}
                  {f.author && ` · ${t.author}: ${f.author}`}
                </span>
                <Link href={base} className="mr-3 font-semibold underline">
                  {t.clear}
                </Link>
              </>
            )}
            {!filtered &&
              data.topics.slice(0, 15).map((x) => (
                <Link key={x} href={`${base}?chu-de=${encodeURIComponent(x)}`} className="rounded-full border border-line bg-white px-3 py-1 text-coal-800 hover:border-coal-300">
                  {x}
                </Link>
              ))}
          </div>
        )}
        {data.items.length === 0 ? (
          <p className="mt-8 rounded-card border border-dashed border-line bg-white p-8 text-muted">{filtered ? t.noMatch : t.empty}</p>
        ) : (
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((i) => (
              <li key={i.id} className="relative flex gap-4 rounded-card border border-line bg-white p-5 shadow-soft hover:border-gold-500">
                {i.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={i.cover} alt="" loading="lazy" className="h-32 w-22 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span aria-hidden className="grid h-32 w-22 shrink-0 place-items-center rounded-lg bg-gold-100 text-gold-700">
                    {i.kind === "book" ? <BookOpen className="size-7" /> : <FileText className="size-7" />}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gold-600">{i.category ? pick(i.category, locale) : LIBRARY_KIND_LABELS[i.kind][locale]}</p>
                  <h2 className="mt-1 line-clamp-2 font-semibold text-coal-900">
                    <Link href={`${base}/${i.id}`} className="after:absolute after:inset-0">
                      {i.title}
                    </Link>
                  </h2>
                  <p className="truncate text-sm text-muted">{i.authors.join(", ")}</p>
                  <p className="mt-2 text-sm text-coal-700">
                    {i.copies_total > 0 ? (i.copies_left > 0 ? t.copies.replace("{n}", String(i.copies_left)).replace("{total}", String(i.copies_total)) : t.out) : i.has_file ? t.download : ""}
                  </p>
                  {i.rating.count > 0 && (
                    <p className="mt-1 flex items-center gap-1 text-sm text-coal-700">
                      <Star className="size-4 fill-gold-500 text-gold-500" aria-hidden /> {i.rating.average}/5 ({i.rating.count})
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {data.pages > 1 && (
          <nav aria-label={t.page} className="mt-8 flex items-center justify-between text-sm font-semibold">
            {data.page > 1 ? <Link href={pageLink(data.page - 1)}>← {t.prev}</Link> : <span />}
            <span className="font-normal text-muted">
              {t.page} {data.page} / {data.pages}
            </span>
            {data.page < data.pages ? <Link href={pageLink(data.page + 1)}>{t.next} →</Link> : <span />}
          </nav>
        )}
      </Section>
    </main>
  );
}
