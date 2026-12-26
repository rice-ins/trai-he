import Link from "next/link";
import { notFound } from "next/navigation";
import { EVENT_TYPE_LABELS, EVENT_TYPES } from "@clb/shared/domain/event";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getEvents, isUpcoming } from "@/lib/events";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils/cn";
import { vnDay } from "@/lib/utils/event-time";
import { Section } from "@/components/ui/section";
import { PageHero } from "@/components/layout/page-hero";
import { EventCard } from "@/components/events/event-card";
import { MonthCalendar } from "@/components/events/month-calendar";

export async function generateMetadata({ params }: PageProps<"/[locale]/su-kien">) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale).events;
  return pageMeta(locale, "/su-kien", t.title, t.lead);
}

/** Danh sách sự kiện (UI07): lịch tháng + bộ lọc sắp diễn ra / đã diễn ra / loại */
export default async function EventsPage({ params, searchParams }: PageProps<"/[locale]/su-kien">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = getDictionary(locale);
  const t = d.events;
  const sp = await searchParams;
  const all = await getEvents();
  const month = typeof sp.thang === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.thang) ? sp.thang : vnDay(new Date()).slice(0, 7);
  const past = sp.xem === "da-dien-ra";
  const type = EVENT_TYPES.find((x) => x === sp.loai) ?? "";
  const inTime = all.filter((e) => isUpcoming(e) !== past);
  // sắp diễn ra: gần nhất lên trước (API trả mới nhất trước)
  const shown = (past ? inTime : [...inTime].reverse()).filter((e) => !type || e.type === type);
  const types = EVENT_TYPES.filter((x) => inTime.some((e) => e.type === x));
  const base = `/${locale}/su-kien`;
  const qs = (o: { past?: boolean; type?: string }) => {
    const p = new URLSearchParams({ ...((o.past ?? past) && { xem: "da-dien-ra" }), ...(o.type && { loai: o.type }) }).toString();
    return p ? `${base}?${p}` : base;
  };
  const pill = (on: boolean) => cn("inline-flex shrink-0 items-center rounded-full border px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors", on ? "border-gold-500 bg-gold-500 text-coal-950" : "border-line bg-white text-coal-800 hover:border-coal-300");

  return (
    <main>
      <PageHero title={t.title} lead={t.lead} crumbLabel={d.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: d.nav.home }, { label: t.title }]} />
      <Section tone="sand">
        <nav aria-label={t.title} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href={qs({ past: false })} aria-current={!past ? "page" : undefined} className={pill(!past)}>
            {t.upcoming}
          </Link>
          <Link href={qs({ past: true })} aria-current={past ? "page" : undefined} className={pill(past)}>
            {t.past}
          </Link>
          {types.length > 1 &&
            types.map((x) => (
              <Link key={x} href={qs({ type: type === x ? "" : x })} aria-current={type === x ? "true" : undefined} className={pill(type === x)}>
                {EVENT_TYPE_LABELS[x][locale]}
              </Link>
            ))}
        </nav>
        {shown.length === 0 ? (
          <p className="mt-8 rounded-card border border-dashed border-line bg-white p-8 text-muted">{past ? t.empty : t.noUpcoming}</p>
        ) : (
          <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((e) => (
              <EventCard key={e.event_code} item={e} locale={locale} t={t} />
            ))}
          </ul>
        )}
        <section aria-label={t.calendar} className="mt-14">
          <MonthCalendar month={month} events={all.filter((e) => vnDay(e.starts_at).startsWith(month))} locale={locale} t={t} base={base} />
        </section>
      </Section>
    </main>
  );
}
