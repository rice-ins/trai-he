import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, HandHeart, Rocket, ShieldCheck } from "lucide-react";
import { t as pick, type I18nText } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { Club } from "@/lib/clubs";
import type { NewsItem } from "@/lib/content/get";
import type { LibraryCard } from "@/lib/library";
import type { PublicProject } from "@/lib/projects";
import { formatDay } from "@/lib/utils/text";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { BookCover } from "@/components/library/book-cover";
import { day, ProjectStatusBadge } from "@/components/projects/project-card";

type Base = { locale: Locale; t: Dictionary };
const zoom = "transition-transform duration-500 group-hover:scale-105";

/** Tiêu đề khối + nút "Xem tất cả" */
export function Head({ title, lead, href, label }: { title: string; lead?: string; href?: string; label?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <SectionHeading title={title} description={lead} />
      {href && (
        <Button href={href} variant="outline">
          {label} <ArrowRight className="size-4" aria-hidden />
        </Button>
      )}
    </div>
  );
}

/** Dải con số ngay dưới đầu trang */
export function StatsBar({ stats, locale }: { stats: { value: number; suffix: string; label: I18nText }[]; locale: Locale }) {
  if (!stats.length) return null;
  return (
    <div className="border-b border-line bg-white">
      <Container>
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {stats.slice(0, 4).map((s) => (
            <div key={pick(s.label, locale)} className="flex flex-col-reverse justify-end gap-1 border-line py-6 pr-4 sm:flex-row-reverse sm:items-center sm:gap-4 lg:border-l lg:px-8 lg:first:border-l-0 lg:first:pl-0">
              <dt className="text-sm leading-snug text-muted">{pick(s.label, locale)}</dt>
              <dd className="font-display text-4xl font-semibold text-riva-600">
                {s.value.toLocaleString(locale === "vi" ? "vi-VN" : "en-US")}
                <span className="text-gold-600">{s.suffix}</span>
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </div>
  );
}

/** Các CLB dạng thẻ ảnh đứng; CLB chưa có ảnh thì nền chuyển sắc. Điện thoại: vuốt ngang */
export function ClubTiles({ clubs, locale, t }: Base & { clubs: Club[] }) {
  return (
    <ul className="-mx-5 mt-12 flex snap-x gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
      {clubs.slice(0, 6).map((c) => (
        <li key={c.id} className="group relative isolate flex aspect-[4/5] w-[78vw] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-card bg-gradient-to-br from-riva-500 to-riva-700 p-6 text-white shadow-soft sm:aspect-[4/4.4] sm:w-auto">
          {c.cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.cover} alt="" loading="lazy" className={`absolute inset-0 -z-20 size-full object-cover ${zoom}`} />
          )}
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-riva-700 from-10% via-riva-700/60 via-45% to-transparent to-75%" />
          {c.status === "active" && c.recruiting && <span className="absolute top-5 left-5 rounded-full bg-gold-500 px-3 py-1 text-xs font-semibold text-coal-950">{t.clubs.recruiting}</span>}
          <h3 className="text-2xl font-semibold">
            <Link href={`/${locale}/cau-lac-bo/${c.slug}`} className="after:absolute after:inset-0">
              {pick(c.name, locale)}
            </Link>
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-white/90">{pick(c.summary, locale)}</p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-400">
            {t.common.readMore} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Bốn bước tham gia — có thứ tự thật nên đánh số */
export function Steps({ t }: { t: Dictionary }) {
  return (
    <Section tone="riva">
      <SectionHeading dark title={t.home.stepsTitle} description={t.home.stepsLead} />
      <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {t.home.steps.map((s, i) => (
          <li key={s.title} className="border-t-2 border-gold-500 pt-5">
            <span aria-hidden className="font-display text-5xl font-semibold text-gold-400">{i + 1}</span>
            <h3 className="mt-3 text-xl font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/90">{s.body}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

const WHY_ICONS = [Rocket, HandHeart, BadgeCheck, ShieldCheck];
export function Why({ t }: { t: Dictionary }) {
  return (
    <Section>
      <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
        <SectionHeading title={t.home.whyTitle} />
        <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
          {t.home.why.map((w, i) => {
            const Icon = WHY_ICONS[i];
            return (
              <li key={w.title} className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold-500 text-coal-950">
                  <Icon className="size-6" aria-hidden />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-coal-900">{w.title}</h3>
                  <p className="mt-1 leading-relaxed text-muted">{w.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}

/** 1 dự án lớn + các dự án nhỏ bên cạnh */
export function ProjectsShowcase({ projects, locale, t }: Base & { projects: PublicProject[] }) {
  const [main, ...rest] = projects;
  if (!main) return null;
  const to = (p: PublicProject) => `/${locale}/du-an/${p.project_code.toLowerCase()}`;
  const pic = (p: PublicProject, cls: string) =>
    p.cover ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={p.cover} alt="" loading="lazy" className={`${cls} object-cover ${zoom}`} />
    ) : (
      <div aria-hidden className={`${cls} bg-dots`} />
    );
  return (
    <Section tone="sand">
      <Head title={t.projects.featured} lead={t.projects.featuredLead} href={`/${locale}/du-an`} label={t.common.viewAll} />
      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <article className="group relative flex flex-col overflow-hidden rounded-card bg-white shadow-soft">
          <div className="overflow-hidden">{pic(main, "aspect-[16/10] w-full")}</div>
          <div className="flex flex-1 flex-col p-7">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-riva-600">{main.club && pick(main.club.name, locale)}</p>
              <ProjectStatusBadge status={main.status} locale={locale} />
            </div>
            <h3 className="mt-3 text-2xl leading-snug font-semibold text-coal-900 md:text-3xl">
              <Link href={to(main)} className="after:absolute after:inset-0">
                {pick(main.name, locale)}
              </Link>
            </h3>
            <p className="mt-3 leading-relaxed text-coal-700">{main.goals}</p>
            <p className="mt-auto pt-5 text-sm text-muted">
              {day(main.start_date, locale)} – {day(main.end_date, locale)}
            </p>
          </div>
        </article>
        <ul className="grid gap-5">
          {rest.slice(0, 4).map((p) => (
            <li key={p.project_code} className="group relative grid grid-cols-[7.5rem_1fr] overflow-hidden rounded-card bg-white shadow-soft sm:grid-cols-[10rem_1fr]">
              <div className="overflow-hidden">{pic(p, "size-full min-h-32")}</div>
              <div className="min-w-0 p-5">
                <p className="truncate text-xs font-semibold text-riva-600">{p.club && pick(p.club.name, locale)}</p>
                <h3 className="mt-1.5 line-clamp-2 leading-snug font-semibold text-coal-900">
                  <Link href={to(p)} className="after:absolute after:inset-0">
                    {pick(p.name, locale)}
                  </Link>
                </h3>
                <div className="mt-3">
                  <ProjectStatusBadge status={p.status} locale={locale} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

/** Giới thiệu hồ sơ năng lực, kèm mẫu hồ sơ dựng bằng chữ (không phải ảnh chụp) */
export function PortfolioFeature({ locale, t, image }: Base & { image?: string }) {
  return (
    <Section>
      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-14 lg:grid-cols-2">
        <div className="relative">
          <div className="aspect-[5/4] overflow-hidden rounded-card bg-dots">
            {image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="" loading="lazy" className="size-full object-cover" />
            )}
          </div>
          <div className="relative -mt-24 ml-6 rounded-card bg-white p-6 shadow-lift sm:ml-16">
            <p className="text-sm font-semibold text-riva-600">{t.home.portfolioSample}</p>
            <ul className="mt-3 divide-y divide-line">
              {t.home.sample.map(([title, cat]) => (
                <li key={title} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-coal-900">{title}</p>
                    <p className="text-xs text-muted">{cat}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">
                    <BadgeCheck className="size-3.5" aria-hidden /> <span className="hidden sm:inline">{t.portfolio.verified}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div>
          <SectionHeading title={t.home.portfolioTitle} description={t.home.portfolioBody} />
          <ul className="mt-7 space-y-3">
            {t.home.portfolioPoints.map((p) => (
              <li key={p} className="flex gap-3 text-coal-800">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-gold-500 text-coal-950">
                  <Check className="size-4" aria-hidden />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <Button href={`/${locale}/dang-ky`} variant="dark" size="lg" className="mt-9">
            {t.home.joinNow}
          </Button>
        </div>
      </div>
    </Section>
  );
}

export function NewsShowcase({ news, locale, t }: Base & { news: NewsItem[] }) {
  const [main, ...rest] = news;
  if (!main) return null;
  const pic = (n: NewsItem, cls: string) =>
    n.cover ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={n.cover} alt="" loading="lazy" className={`${cls} object-cover ${zoom}`} />
    ) : (
      <div aria-hidden className={`${cls} bg-dots`} />
    );
  const meta = (n: NewsItem) => (
    <p className="text-xs font-semibold text-riva-600">
      {t.news.kinds[n.kind] ?? n.kind}
      <span className="mx-2 text-coal-300">·</span>
      <time dateTime={n.date} className="font-medium text-muted">
        {formatDay(n.date, locale)}
      </time>
    </p>
  );
  return (
    <Section>
      <Head title={t.home.newsTitle} lead={t.home.newsLead} href={`/${locale}/tin-tuc`} label={t.common.viewAll} />
      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <article className="group relative">
          <div className="overflow-hidden rounded-card">{pic(main, "aspect-[16/10] w-full")}</div>
          <div className="mt-6">
            {meta(main)}
            <h3 className="mt-2 text-2xl leading-snug font-semibold text-coal-900 md:text-3xl">
              <Link href={`/${locale}/tin-tuc/${main.slug}`} className="group-hover:underline after:absolute after:inset-0">
                {pick(main.title, locale)}
              </Link>
            </h3>
            <p className="mt-3 text-lg leading-relaxed text-coal-700">{pick(main.summary, locale)}</p>
          </div>
        </article>
        <ul className="divide-y divide-line">
          {rest.slice(0, 4).map((n) => (
            <li key={n.slug} className="group relative grid grid-cols-[7rem_1fr] gap-5 py-5 first:pt-0 sm:grid-cols-[9rem_1fr]">
              <div className="overflow-hidden rounded-xl">{pic(n, "aspect-[4/3] w-full")}</div>
              <div className="min-w-0">
                {meta(n)}
                <h3 className="mt-1.5 line-clamp-3 leading-snug font-semibold text-coal-900">
                  <Link href={`/${locale}/tin-tuc/${n.slug}`} className="group-hover:underline after:absolute after:inset-0">
                    {pick(n.title, locale)}
                  </Link>
                </h3>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

export function LibraryStrip({ items, locale, t }: Base & { items: LibraryCard[] }) {
  if (items.length < 3) return null;
  return (
    <Section tone="sand">
      <Head title={t.home.libraryTitle} lead={t.home.libraryLead} href={`/${locale}/thu-vien`} label={t.library.title} />
      <ul className="-mx-5 mt-12 flex snap-x gap-6 overflow-x-auto px-5 pb-4 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
        {items.slice(0, 6).map((i) => (
          <li key={i.id} className="group relative w-40 shrink-0 snap-start lg:w-auto">
            <div className="transition-transform duration-300 group-hover:-translate-y-2">
              {i.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={i.cover} alt="" loading="lazy" className="aspect-[2/3] w-full rounded-lg object-cover shadow-soft" />
              ) : (
                <BookCover title={i.title} author={i.authors.join(", ")} className="aspect-[2/3] w-full text-2xl" />
              )}
            </div>
            <h3 className="mt-4 line-clamp-2 text-sm leading-snug font-semibold text-coal-900">
              <Link href={`/${locale}/thu-vien/${i.id}`} className="after:absolute after:inset-0">
                {i.title}
              </Link>
            </h3>
            <p className="mt-1 truncate text-xs text-muted">{i.authors.join(", ")}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Câu hỏi thường gặp: dùng <details> nên mở được cả khi tắt JavaScript */
export function Faq({ t }: { t: Dictionary }) {
  return (
    <Section>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeading title={t.home.faqTitle} />
        <div className="divide-y divide-line border-y border-line">
          {t.home.faq.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold text-coal-900 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-gold-500 text-xl leading-none text-coal-950 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-2xl leading-relaxed text-coal-700">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
