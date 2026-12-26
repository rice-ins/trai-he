import { notFound } from "next/navigation";
import { CalendarDays, MapPin } from "lucide-react";
import { ROLE_LABELS, t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getClubBoard, getClubs } from "@/lib/clubs";
import { getEvents, isUpcoming } from "@/lib/events";
import { EventCard } from "@/components/events/event-card";
import { getProjects } from "@/lib/projects";
import { ProjectCard } from "@/components/projects/project-card";
import { pageMeta } from "@/lib/seo";
import { lines, paragraphs } from "@/lib/utils/text";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { PageHero } from "@/components/layout/page-hero";
import { ClubCard, ClubStatus } from "@/components/clubs/club-card";

export async function generateMetadata({ params }: PageProps<"/[locale]/cau-lac-bo/[slug]">) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const club = (await getClubs()).find((c) => c.slug === slug);
  if (!club) return {};
  return pageMeta(locale, `/cau-lac-bo/${slug}`, pick(club.name, locale), pick(club.summary, locale) || undefined, club.logo || undefined);
}

/** Chi tiết CLB (UI04, WEB05): giới thiệu, mục tiêu, đối tượng, quyền lợi, điều kiện, lịch sinh hoạt, cách đăng ký */
export default async function ClubPage({ params }: PageProps<"/[locale]/cau-lac-bo/[slug]">) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const clubs = await getClubs();
  const club = clubs.find((c) => c.slug === slug);
  if (!club) notFound();

  const name = pick(club.name, locale);
  const description = pick(club.description, locale);
  const blocks = [
    { title: t.clubs.goals, items: lines(pick(club.goals, locale)) },
    { title: t.clubs.audience, items: lines(pick(club.audience, locale)) },
    { title: t.clubs.benefits, items: lines(pick(club.benefits, locale)) },
    { title: t.clubs.requirements, items: lines(pick(club.requirements, locale)) },
  ].filter((b) => b.items.length > 0);
  const schedule = pick(club.schedule, locale);
  const location = pick(club.location, locale);
  const others = clubs.filter((c) => c.id !== club.id).slice(0, 3);
  const [board, projects, events] = await Promise.all([getClubBoard(club.slug), getProjects(club.slug), getEvents(club.slug)]);
  const upcoming = events.filter(isUpcoming).reverse().slice(0, 3);
  const open = club.status === "active" && club.recruiting;

  return (
    <main>
      <PageHero
        image={club.cover || undefined}
        title={name}
        lead={pick(club.summary, locale) || undefined}
        crumbLabel={t.nav.breadcrumb}
        crumbs={[{ href: `/${locale}`, label: t.nav.home }, { href: `/${locale}/cau-lac-bo`, label: t.clubs.title }, { label: name }]}
      >
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="rounded-full border border-coal-900/15 px-3 py-1 text-xs font-semibold tracking-wider">{club.club_code}</span>
          <ClubStatus club={club} t={t} />
        </div>
      </PageHero>

      <Container className="grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_22rem] lg:py-20">
        <div className="space-y-12">
          {description ? (
            <section>
              <h2 className="text-2xl font-semibold text-coal-900">{t.clubs.about}</h2>
              <div className="mt-4 space-y-4 text-lg leading-relaxed text-coal-700">
                {paragraphs(description).map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </section>
          ) : (
            blocks.length === 0 && <p className="rounded-card border border-dashed border-line p-8 text-muted">{t.common.updating}</p>
          )}
          {blocks.map((b) => (
            <section key={b.title}>
              <h2 className="text-2xl font-semibold text-coal-900">{b.title}</h2>
              <ul className="mt-4 space-y-2.5">
                {b.items.map((item) => (
                  <li key={item} className="flex gap-3 leading-relaxed text-coal-700">
                    <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-gold-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {(schedule || location) && (
            <dl className="space-y-5 rounded-card border border-line bg-white p-6 shadow-soft">
              {schedule && (
                <div className="flex gap-3">
                  <CalendarDays className="mt-0.5 size-5 shrink-0 text-gold-600" aria-hidden />
                  <div>
                    <dt className="text-sm font-semibold text-coal-900">{t.clubs.schedule}</dt>
                    <dd className="mt-1 text-sm leading-relaxed whitespace-pre-line text-muted">{schedule}</dd>
                  </div>
                </div>
              )}
              {location && (
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-gold-600" aria-hidden />
                  <div>
                    <dt className="text-sm font-semibold text-coal-900">{t.clubs.location}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-muted">{location}</dd>
                  </div>
                </div>
              )}
            </dl>
          )}
          {board.length > 0 && (
            <div className="rounded-card border border-line bg-white p-6 shadow-soft">
              <h2 className="font-semibold text-coal-900">{t.clubs.board}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {board.map((b) => (
                  <li key={b.role + b.name} className="flex items-center justify-between gap-3">
                    <span className="text-coal-800">{b.name}</span>
                    <span className="text-xs text-muted">{ROLE_LABELS[b.role][locale]}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="rounded-card bg-gradient-to-br from-hero-from to-hero-to p-6 text-coal-950 shadow-soft">
            <h2 className="text-xl font-semibold">{t.clubs.howToJoin}</h2>
            <p className="mt-2 text-sm leading-relaxed text-coal-800">{club.status === "paused" ? t.clubs.pausedNote : open ? t.clubs.howToJoinBody : t.clubs.notRecruiting}</p>
            {open && (
              <Button href={`/${locale}/dang-ky?clb=${club.slug}`} className="mt-5 w-full">
                {t.clubs.joinCta}
              </Button>
            )}
          </div>
        </aside>
      </Container>

      {upcoming.length > 0 && (
        <Section tone="sand">
          <SectionHeading title={t.events.featured} />
          <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => (
              <EventCard key={e.event_code} item={e} locale={locale} t={t.events} />
            ))}
          </ul>
        </Section>
      )}

      {projects.length > 0 && (
        <Section>
          <SectionHeading title={t.clubs.projects} />
          <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 6).map((p) => (
              <ProjectCard key={p.project_code} item={p} locale={locale} />
            ))}
          </ul>
        </Section>
      )}

      {others.length > 0 && (
        <Section tone="sand" className="py-16 md:py-20">
          <SectionHeading title={t.clubs.others} />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((c) => (
              <ClubCard key={c.id} club={c} locale={locale} t={t} />
            ))}
          </ul>
        </Section>
      )}
    </main>
  );
}
