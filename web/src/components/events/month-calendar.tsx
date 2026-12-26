import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { PublicEvent } from "@/lib/events";
import { timeOnly, vnDay } from "@/lib/utils/event-time";
import { cn } from "@/lib/utils/cn";

const shift = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};

/** Lịch tháng (bắt đầu từ thứ Hai). Điện thoại: danh sách các ngày có sự kiện; máy tính: ô lịch */
export function MonthCalendar({ month, events, locale, t, base }: { month: string; events: PublicEvent[]; locale: Locale; t: Dictionary["events"]; base: string }) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lang = locale === "vi" ? "vi-VN" : "en-GB";
  const byDay = new Map<string, PublicEvent[]>();
  for (const e of [...events].reverse()) byDay.set(vnDay(e.starts_at), [...(byDay.get(vnDay(e.starts_at)) ?? []), e]);
  const days = Array.from({ length: total }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const today = vnDay(new Date());
  const weekday = (i: number) => new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + i)));
  const link = (e: PublicEvent) => (
    <Link key={e.event_code} href={`/${locale}/su-kien/${e.event_code.toLowerCase()}`} className="block rounded-md bg-gold-100 px-2 py-1 text-xs leading-snug font-medium text-coal-900 hover:bg-gold-500">
      {timeOnly(e.starts_at, locale)} {pick(e.name, locale)}
    </Link>
  );
  const nav = "grid size-10 place-items-center rounded-full border border-line bg-white hover:border-coal-300";
  const active = days.filter((d) => byDay.has(d));

  return (
    <div className="rounded-card border border-line bg-white p-5 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-coal-900 first-letter:uppercase">{new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(first)}</h2>
        <div className="flex gap-2">
          <Link href={`${base}?thang=${shift(month, -1)}`} aria-label={t.prevMonth} className={nav}>
            <ChevronLeft className="size-4" />
          </Link>
          <Link href={`${base}?thang=${shift(month, 1)}`} aria-label={t.nextMonth} className={nav}>
            <ChevronRight className="size-4" />
          </Link>
        </div>
      </div>
      <ul className="mt-4 space-y-3 md:hidden">
        {active.length === 0 && <li className="text-sm text-muted">{t.empty}</li>}
        {active.map((d) => (
          <li key={d} className="flex gap-3">
            <span className="w-8 shrink-0 pt-0.5 text-lg font-semibold text-coal-900">{Number(d.slice(8))}</span>
            <div className="min-w-0 flex-1 space-y-1">{byDay.get(d)!.map(link)}</div>
          </li>
        ))}
      </ul>
      <div className="mt-4 hidden grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line text-sm md:grid">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="bg-sand px-2 py-2 text-center text-xs font-semibold text-muted">
            {weekday(i)}
          </div>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <div key={`a${i}`} className="bg-white/60" />
        ))}
        {days.map((d) => (
          <div key={d} className="min-h-24 space-y-1 bg-white p-2">
            <span className={cn("inline-grid size-6 place-items-center rounded-full text-xs font-semibold", d === today ? "bg-coal-900 text-white" : "text-coal-700")}>{Number(d.slice(8))}</span>
            {byDay.get(d)?.map(link)}
          </div>
        ))}
        {Array.from({ length: (7 - ((lead + total) % 7)) % 7 }, (_, i) => (
          <div key={`z${i}`} className="bg-white/60" />
        ))}
      </div>
    </div>
  );
}
