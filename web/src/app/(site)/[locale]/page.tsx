import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale, LOCALES } from "@/i18n/config";
import { getClubs } from "@/lib/clubs";
import { getHome, getNews, getPartners, getSponsor } from "@/lib/content/get";
import { getEvents, isUpcoming } from "@/lib/events";
import { searchLibrary } from "@/lib/library";
import { getProjects } from "@/lib/projects";
import { localHref, paragraphs } from "@/lib/utils/text";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { EventCard } from "@/components/events/event-card";
import { Hero } from "@/components/home/hero";
import { ClubTiles, Faq, Head, LibraryStrip, NewsShowcase, PortfolioFeature, ProjectsShowcase, StatsBar, Steps, Why } from "@/components/home/sections";

/** Tính lại mỗi giờ: sự kiện đã qua tự rời trang chủ */
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  return { alternates: { canonical: `/${locale}`, languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])) } };
}

/**
 * Trang chủ (UI01, SRS 4.3): đầu trang kèm sự kiện gần nhất, con số, giới thiệu, các CLB, bốn bước tham gia, dự án, sự kiện,
 * hồ sơ năng lực, câu chuyện, tin tức, thư viện, đơn vị bảo trợ và đối tác, hỏi đáp, lời mời. Khối nào chưa có dữ liệu thì ẩn.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [home, clubs, news, partners, sponsor, projects, events, library] = await Promise.all([getHome(), getClubs(), getNews(), getPartners(), getSponsor(), getProjects(), getEvents(), searchLibrary({ kind: "book" })]);
  const upcoming = events.filter(isUpcoming).reverse();
  const to = (path: string) => `/${locale}${path}`;

  const banner = home.banners[0];
  const cta = banner?.cta.href ? { href: localHref(banner.cta.href, locale), label: pick(banner.cta.label, locale) || t.home.joinNow } : { href: to("/dang-ky"), label: t.home.joinNow };
  const introBody = pick(home.intro.body, locale);
  const stories = home.stories.filter((s) => pick(s.quote, locale));

  return (
    <main>
      <Hero locale={locale} t={t} image={banner?.image ?? ""} title={banner ? pick(banner.title, locale) : ""} subtitle={(banner && pick(banner.subtitle, locale)) || t.home.intro} cta={cta} events={upcoming.slice(0, 3)} />
      <StatsBar stats={home.stats} locale={locale} />

      {introBody && (
        <Section>
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <SectionHeading title={pick(home.intro.title, locale) || t.home.introTitle} />
              <div className="mt-6 space-y-4 text-lg leading-relaxed text-coal-700">
                {paragraphs(introBody).map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <Link href={to("/gioi-thieu")} className="mt-8 inline-flex items-center gap-1.5 font-semibold text-riva-600 underline decoration-gold-500 decoration-2 underline-offset-4 hover:decoration-riva-600">
                {t.home.aboutLink} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            {home.intro.image && (
              <div className="relative">
                <div aria-hidden className="absolute -inset-3 rotate-2 rounded-card bg-gold-500" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={home.intro.image} alt="" loading="lazy" className="relative aspect-[4/3] w-full rounded-card object-cover shadow-lift" />
              </div>
            )}
          </div>
        </Section>
      )}

      <Section id="clubs" tone="sand">
        <Head title={t.home.clubsTitle} lead={t.home.clubsLead} href={to("/cau-lac-bo")} label={t.common.viewAll} />
        {clubs.length === 0 ? <p className="mt-10 rounded-card border border-dashed border-line bg-white p-8 text-muted">{t.clubs.empty}</p> : <ClubTiles clubs={clubs} locale={locale} t={t} />}
      </Section>

      <Steps t={t} />
      <Why t={t} />
      <ProjectsShowcase projects={projects} locale={locale} t={t} />

      {upcoming.length > 0 && (
        <Section>
          <Head title={t.events.featured} lead={t.events.lead} href={to("/su-kien")} label={t.common.viewAll} />
          <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.slice(0, 3).map((e) => (
              <EventCard key={e.event_code} item={e} locale={locale} t={t.events} />
            ))}
          </ul>
        </Section>
      )}

      {stories.length > 0 && (
        <Section tone="brand">
          <SectionHeading brand title={t.home.storiesTitle} />
          <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {stories.slice(0, 6).map((s) => (
              <li key={s.name + pick(s.quote, locale).slice(0, 20)} className="flex flex-col rounded-card bg-white p-7 shadow-soft">
                <blockquote className="flex-1 text-lg leading-relaxed text-coal-800">“{pick(s.quote, locale)}”</blockquote>
                <div className="mt-6 flex items-center gap-3">
                  {s.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.photo} alt="" loading="lazy" className="size-11 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden className="grid size-11 place-items-center rounded-full bg-riva-600 font-semibold text-white">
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

      <PortfolioFeature locale={locale} t={t} image={home.portfolioImage || undefined} />
      <NewsShowcase news={news} locale={locale} t={t} />
      <LibraryStrip items={library.items} locale={locale} t={t} />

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
                      <span aria-hidden className="grid size-7 place-items-center rounded-full bg-gold-500 text-xs font-semibold text-coal-950">{pick(p.name, locale).charAt(0)}</span>
                    )}
                    {pick(p.name, locale)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Container>
      </section>

      <Faq t={t} />

      <section className="relative isolate overflow-hidden bg-riva-600 text-white">
        <div aria-hidden className="absolute -top-32 -left-24 -z-10 size-96 rounded-full bg-riva-300/50 blur-3xl" />
        <div aria-hidden className="absolute -right-20 -bottom-40 -z-10 size-[28rem] rounded-full bg-riva-300/50 blur-3xl" />
        <Container className="py-20 text-center md:py-28">
          <h2 className="mx-auto max-w-3xl text-4xl leading-tight font-semibold md:text-5xl">{pick(home.joinCta.title, locale) || t.home.joinTitle}</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-white/90">{pick(home.joinCta.body, locale) || t.home.joinBody}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button href={to("/dang-ky")} size="lg">
              {t.home.joinNow} <ArrowRight className="size-4" aria-hidden />
            </Button>
            <Button href={to("/lien-he")} size="lg" variant="ghostLight">
              {t.nav.contact}
            </Button>
          </div>
        </Container>
      </section>
    </main>
  );
}
