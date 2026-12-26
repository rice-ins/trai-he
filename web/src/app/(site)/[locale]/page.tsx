import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale, LOCALES } from "@/i18n/config";
import { getClubs } from "@/lib/clubs";
import { getEvents, isUpcoming } from "@/lib/events";
import { getProjects } from "@/lib/projects";
import { getHome, getNews, getPartners, getSponsor } from "@/lib/content/get";
import { localHref, paragraphs } from "@/lib/utils/text";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { ClubCard } from "@/components/clubs/club-card";
import { EventCard } from "@/components/events/event-card";
import { ProjectCard } from "@/components/projects/project-card";
import { NewsCard } from "@/components/news/news-card";

export async function generateMetadata({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  return { alternates: { canonical: `/${locale}`, languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])) } };
}

/**
 * Trang chủ (UI01, SRS 4.3): banner, giới thiệu, các CLB, dự án nổi bật, sự kiện sắp diễn ra, tin hoạt động, câu chuyện thành viên,
 * đơn vị bảo trợ, đối tác, lời mời tham gia. Khối nào chưa có dữ liệu thì ẩn.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [home, clubs, news, partners, sponsor, projects, events] = await Promise.all([getHome(), getClubs(), getNews(), getPartners(), getSponsor(), getProjects(), getEvents()]);
  const upcoming = events.filter(isUpcoming).reverse().slice(0, 3);
  const to = (path: string) => `/${locale}${path}`;

  const banner = home.banners[0];
  const bannerTitle = banner && pick(banner.title, locale);
  const bannerCta = banner?.cta.href ? { href: localHref(banner.cta.href, locale), label: pick(banner.cta.label, locale) || t.home.joinNow } : { href: to("/dang-ky"), label: t.home.joinNow };
  const introBody = pick(home.intro.body, locale);
  const stories = home.stories.filter((s) => pick(s.quote, locale));

  return (
    <main>
      {/* Banner */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-hero-from to-hero-to text-coal-950">
        {banner?.image && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={banner.image} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-hero-from via-hero-from/90 to-hero-from/50" />
          </>
        )}
        <Container className="py-20 md:py-28">
          <p className="text-sm font-semibold tracking-[0.18em] text-gold-700 uppercase">{t.brand.club}</p>
          <h1 className="mt-5 max-w-3xl text-4xl leading-[1.1] font-semibold sm:text-5xl md:text-6xl">
            {bannerTitle ||
              t.brand.tagline.map((line, i) => (
                <span key={line} className={i === t.brand.tagline.length - 1 ? "block text-gold-600" : "block"}>
                  {line}
                </span>
              ))}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-coal-800">{(banner && pick(banner.subtitle, locale)) || t.home.intro}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button href={bannerCta.href} size="lg">
              {bannerCta.label}
            </Button>
            <Button href={to("/gioi-thieu")} size="lg" variant="outline">
              {t.home.aboutLink}
            </Button>
          </div>
        </Container>
      </section>

      {/* Giới thiệu + con số */}
      {(introBody || home.stats.length > 0) && (
        <Section>
          <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div>
              <SectionHeading title={pick(home.intro.title, locale) || t.home.introTitle} />
              <div className="mt-6 space-y-4 text-lg leading-relaxed text-coal-700">
                {paragraphs(introBody).map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <Link href={to("/gioi-thieu")} className="mt-8 inline-flex items-center gap-1.5 font-semibold text-coal-900 underline decoration-gold-500 decoration-2 underline-offset-4 hover:decoration-coal-900">
                {t.home.aboutLink} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            {home.intro.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={home.intro.image} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-card object-cover shadow-lift" />
            ) : (
              home.stats.length > 0 && (
                <dl className="grid grid-cols-2 gap-4">
                  {home.stats.map((s) => (
                    <div key={pick(s.label, locale)} className="rounded-card bg-sand p-6">
                      <dd className="font-display text-4xl font-semibold text-coal-900">
                        {s.value.toLocaleString(locale === "vi" ? "vi-VN" : "en-US")}
                        <span className="text-gold-600">{s.suffix}</span>
                      </dd>
                      <dt className="mt-1 text-sm text-muted">{pick(s.label, locale)}</dt>
                    </div>
                  ))}
                </dl>
              )
            )}
          </div>
          {home.intro.image && home.stats.length > 0 && (
            <dl className="mt-14 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {home.stats.map((s) => (
                <div key={pick(s.label, locale)} className="rounded-card bg-sand p-6">
                  <dd className="font-display text-4xl font-semibold text-coal-900">
                    {s.value.toLocaleString(locale === "vi" ? "vi-VN" : "en-US")}
                    <span className="text-gold-600">{s.suffix}</span>
                  </dd>
                  <dt className="mt-1 text-sm text-muted">{pick(s.label, locale)}</dt>
                </div>
              ))}
            </dl>
          )}
        </Section>
      )}

      {/* Các CLB */}
      <Section id="clubs" tone="sand">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading title={t.home.clubsTitle} description={t.home.clubsLead} />
          <Button href={to("/cau-lac-bo")} variant="outline">
            {t.common.viewAll}
          </Button>
        </div>
        {clubs.length === 0 ? (
          <p className="mt-10 rounded-card border border-dashed border-line bg-white p-8 text-muted">{t.clubs.empty}</p>
        ) : (
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {clubs.slice(0, 6).map((c) => (
              <ClubCard key={c.id} club={c} locale={locale} t={t} />
            ))}
          </ul>
        )}
      </Section>

      {/* Dự án nổi bật */}
      {projects.length > 0 && (
        <Section>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading title={t.projects.featured} description={t.projects.featuredLead} />
            <Button href={to("/du-an")} variant="outline">
              {t.common.viewAll}
            </Button>
          </div>
          <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 3).map((p) => (
              <ProjectCard key={p.project_code} item={p} locale={locale} />
            ))}
          </ul>
        </Section>
      )}

      {/* Sự kiện sắp diễn ra */}
      {upcoming.length > 0 && (
        <Section tone="sand">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading title={t.events.featured} description={t.events.lead} />
            <Button href={to("/su-kien")} variant="outline">
              {t.common.viewAll}
            </Button>
          </div>
          <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => (
              <EventCard key={e.event_code} item={e} locale={locale} t={t.events} />
            ))}
          </ul>
        </Section>
      )}

      {/* Tin hoạt động */}
      {news.length > 0 && (
        <Section>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading title={t.home.newsTitle} description={t.home.newsLead} />
            <Button href={to("/tin-tuc")} variant="outline">
              {t.common.viewAll}
            </Button>
          </div>
          <ul className="mt-12 grid gap-6 md:grid-cols-3">
            {news.slice(0, 3).map((n) => (
              <NewsCard key={n.slug} item={n} locale={locale} t={t} />
            ))}
          </ul>
        </Section>
      )}

      {/* Câu chuyện thành viên */}
      {stories.length > 0 && (
        <Section tone="sand">
          <SectionHeading title={t.home.storiesTitle} />
          <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {stories.slice(0, 6).map((s) => (
              <li key={s.name + pick(s.quote, locale).slice(0, 20)} className="flex flex-col rounded-card bg-white p-7 shadow-soft">
                <blockquote className="flex-1 text-lg leading-relaxed text-coal-800">“{pick(s.quote, locale)}”</blockquote>
                <div className="mt-6 flex items-center gap-3">
                  {s.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.photo} alt="" loading="lazy" className="size-11 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden className="grid size-11 place-items-center rounded-full bg-gold-100 font-semibold text-gold-700">
                      {s.name.trim().charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="text-sm">
                    <p className="font-semibold text-coal-900">{s.name}</p>
                    {pick(s.club, locale) && <p className="text-muted">{pick(s.club, locale)}</p>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* Đơn vị bảo trợ + đối tác */}
      <section id="sponsor" className="border-t border-line bg-white py-16">
        <Container>
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-5">
              {sponsor.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={sponsor.logo} alt="" loading="lazy" className="h-16 w-auto" />
              )}
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-gold-600 uppercase">{t.sponsor.label}</p>
                <p className="mt-1 text-lg font-semibold text-coal-900">{pick(sponsor.name, locale) || t.sponsor.name}</p>
              </div>
            </div>
            <Button href={to("/doi-tac")} variant="outline">
              {t.nav.partners}
            </Button>
          </div>
          {partners.length > 0 && (
            <div className="mt-12 border-t border-line pt-10">
              <p className="text-sm font-semibold text-coal-900">{t.home.partnersTitle}</p>
              <ul className="mt-5 flex flex-wrap gap-3">
                {partners.map((p) => (
                  <li key={p.slug} className="flex items-center gap-2.5 rounded-full border border-line bg-white py-2 pr-4 pl-2 text-sm font-medium text-coal-800">
                    {p.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.logo} alt="" loading="lazy" className="size-7 rounded-full object-contain" />
                    ) : (
                      <span aria-hidden className="size-7 rounded-full bg-sand" />
                    )}
                    {pick(p.name, locale)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Container>
      </section>

      {/* Lời mời tham gia */}
      <Section tone="brand" className="py-16 md:py-20">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <SectionHeading brand title={pick(home.joinCta.title, locale) || t.home.joinTitle} description={pick(home.joinCta.body, locale) || t.home.joinBody} />
          <Button href={to("/dang-ky")} variant="dark" size="lg" className="self-start md:self-auto">
            {t.home.joinNow}
          </Button>
        </div>
      </Section>
    </main>
  );
}
