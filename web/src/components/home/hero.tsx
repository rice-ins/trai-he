import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { imageOf, nextSession, type PublicEvent } from "@/lib/events";
import { dateTime, vnDay } from "@/lib/utils/event-time";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

type Props = { locale: Locale; t: Dictionary; image: string; title: string; subtitle: string; cta: { href: string; label: string }; events: PublicEvent[] };

/** Đầu trang chủ: ảnh lớn phủ sáng, thông điệp bên trái, thẻ sự kiện gần nhất bên phải (không có sự kiện thì chỉ còn thông điệp) */
export function Hero({ locale, t, image, title, subtitle, cta, events }: Props) {
  const [next, ...others] = events;
  const start = next ? nextSession(next).starts_at : "";
  const days = next ? Math.round((Date.parse(vnDay(start)) - Date.parse(vnDay(new Date()))) / 86400_000) : 0;
  const to = (e: PublicEvent) => `/${locale}/su-kien/${e.event_code.toLowerCase()}`;
  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-hero-from to-hero-to">
      {image && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-white/85 via-white/75 to-white/60 lg:bg-gradient-to-r lg:from-white lg:via-white/80 lg:to-white/10" />
        </>
      )}
      <Container className="grid grid-cols-[minmax(0,1fr)] items-center gap-12 py-16 md:py-24 lg:min-h-[38rem] lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div>
          <p className="inline-flex rounded-full bg-riva-600 px-4 py-1.5 text-sm font-semibold text-white">{t.brand.club}</p>
          <h1 className="mt-6 text-4xl leading-[1.1] font-semibold text-coal-900 sm:text-5xl md:text-6xl xl:text-7xl">
            {title ||
              t.brand.tagline.map((line, i) => (
                <span key={line} className={i === t.brand.tagline.length - 1 ? "block text-riva-600" : "block"}>
                  {i === t.brand.tagline.length - 1 ? <span className="bg-[linear-gradient(transparent_72%,var(--color-gold-400)_72%,var(--color-gold-400)_92%,transparent_92%)]">{line}</span> : line}
                </span>
              ))}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-coal-800">{subtitle}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button href={cta.href} size="lg">
              {cta.label} <ArrowRight className="size-4" aria-hidden />
            </Button>
            <Button href={`/${locale}/cau-lac-bo`} size="lg" variant="dark">
              {t.home.exploreClubs}
            </Button>
          </div>
        </div>

        {next && (
          <aside aria-label={t.home.nextEvent} className="relative">
            <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rounded-[1.75rem] bg-gold-500" />
            <div className="relative overflow-hidden rounded-[1.75rem] bg-white shadow-lift">
              <Link href={to(next)} className="group block">
                {imageOf(next.banner, locale) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageOf(next.banner, locale)} alt="" className="aspect-[16/9] w-full object-cover" />
                )}
                <div className="p-6 pb-4">
                  <p className="flex items-center justify-between gap-3 text-xs font-semibold">
                    <span className="rounded-full bg-riva-600 px-3 py-1 text-white">{next.featured ? t.events.pinned : t.home.nextEvent}</span>
                    <span className="rounded-full bg-gold-100 px-3 py-1 text-gold-700">{days > 0 ? t.home.daysLeft.replace("{n}", String(days)) : t.home.today}</span>
                  </p>
                  <h2 className="mt-4 text-xl leading-snug font-semibold text-coal-900 group-hover:underline">{pick(next.name, locale)}</h2>
                  <p className="mt-3 flex gap-2 text-sm text-coal-700">
                    <CalendarDays className="mt-0.5 size-4 shrink-0 text-riva-600" aria-hidden /> {dateTime(start, locale)}
                  </p>
                  <p className="mt-1.5 flex gap-2 text-sm text-coal-700">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-riva-600" aria-hidden /> {next.format === "online" ? t.events.online : next.location || t.events.venueTba}
                  </p>
                </div>
              </Link>
              {others.length > 0 && (
                <ul className="mx-6 divide-y divide-line border-t border-line pb-3 text-sm">
                  {others.slice(0, 2).map((e) => (
                    <li key={e.event_code}>
                      <Link href={to(e)} className="flex items-center justify-between gap-3 py-3 font-medium text-coal-900 hover:underline">
                        <span className="min-w-0 truncate">{pick(e.name, locale)}</span>
                        <ArrowRight className="size-4 shrink-0 text-riva-600" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        )}
      </Container>
    </section>
  );
}
