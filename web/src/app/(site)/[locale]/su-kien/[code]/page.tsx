import Link from "next/link";
import { notFound } from "next/navigation";
import { EVENT_AUDIENCE_LABELS, EVENT_LABELS, EVENT_TYPE_LABELS } from "@clb/shared/domain/event";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getEvent, mineOrNull, type MyRegistration } from "@/lib/events";
import { pageMeta } from "@/lib/seo";
import { dateTime, range } from "@/lib/utils/event-time";
import { Container } from "@/components/ui/container";
import { PageHero } from "@/components/layout/page-hero";
import { RegisterBox } from "@/components/events/register-box";

export async function generateMetadata({ params }: PageProps<"/[locale]/su-kien/[code]">) {
  const { locale, code } = await params;
  if (!isLocale(locale)) return {};
  const e = await getEvent(code);
  return e ? pageMeta(locale, `/su-kien/${code}`, pick(e.name, locale), pick(e.content, locale).slice(0, 160), e.banner || undefined) : {};
}

/** Chi tiết sự kiện (UI08): thông tin + đăng ký */
export default async function EventPage({ params }: PageProps<"/[locale]/su-kien/[code]">) {
  const { locale, code } = await params;
  if (!isLocale(locale)) notFound();
  const [e, mine] = await Promise.all([getEvent(code), mineOrNull<MyRegistration>(`/api/me/events/${encodeURIComponent(code)}`)]);
  if (!e) notFound();
  const d = getDictionary(locale);
  const t = d.events;
  const card = "rounded-card border border-line bg-white p-6 shadow-soft";
  const rows: [string, React.ReactNode][] = [
    [t.time, range(e.starts_at, e.ends_at, locale)],
    [t.venue, e.format === "online" ? t.online : e.location],
    [t.host, <Link key="club" href={`/${locale}/cau-lac-bo/${e.club.slug}`} className="hover:underline">{pick(e.club.name, locale)}</Link>],
    [t.audience, EVENT_AUDIENCE_LABELS[e.audience][locale]],
    ...(e.register_deadline ? [[t.deadline, dateTime(e.register_deadline, locale)] as [string, React.ReactNode]] : []),
    [t.seats, e.capacity ? `${e.capacity} (${t.seatsLeft.replace("{n}", String(e.left))})` : t.unlimited],
  ];
  return (
    <main>
      <PageHero title={pick(e.name, locale)} crumbLabel={d.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: d.nav.home }, { href: `/${locale}/su-kien`, label: t.title }, { label: e.event_code }]}>
        <p className="mt-4 font-medium text-coal-800">
          {EVENT_TYPE_LABELS[e.type][locale]} · {EVENT_LABELS[e.status][locale]}
        </p>
      </PageHero>
      <div className="bg-sand">
        <Container className="grid gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:py-16">
          <div className="space-y-6">
            {e.banner && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={e.banner} alt="" className="aspect-[16/8] w-full rounded-card object-cover shadow-soft" />
            )}
            <section className={card}>
              <p className="leading-relaxed whitespace-pre-line text-coal-700">{pick(e.content, locale)}</p>
            </section>
            {e.summary && (
              <section className={card}>
                <h2 className="text-xl font-semibold text-coal-900">{t.summary}</h2>
                <p className="mt-3 leading-relaxed whitespace-pre-line text-coal-700">{e.summary}</p>
              </section>
            )}
          </div>
          <aside className="space-y-6">
            <section className={card}>
              <dl className="space-y-4 text-sm">
                {rows.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-muted">{k}</dt>
                    <dd className="mt-1 font-semibold text-coal-900">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className={card}>
              <h2 className="mb-4 text-lg font-semibold text-coal-900">{t.registerTitle}</h2>
              <RegisterBox code={e.event_code} locale={locale} t={t} block={e.status === "approved" ? e.block : e.status} audience={e.audience} needsApproval={e.needs_approval} signedIn={!!mine} mine={mine?.status ?? ""} />
            </section>
          </aside>
        </Container>
      </div>
    </main>
  );
}
