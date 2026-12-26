import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { EVENT_LABELS, EVENT_TYPE_LABELS } from "@clb/shared/domain/event";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { imageOf, nextSession, type PublicEvent } from "@/lib/events";
import { cn } from "@/lib/utils/cn";
import { range } from "@/lib/utils/event-time";

/** Thẻ sự kiện: ảnh, loại, thời gian, địa điểm, số chỗ còn lại */
export function EventCard({ item, locale, t }: { item: PublicEvent; locale: Locale; t: Dictionary["events"] }) {
  const badge = item.featured ? t.pinned : item.status !== "approved" ? EVENT_LABELS[item.status][locale] : item.block === "full" ? t.block.full : item.left !== null ? t.seatsLeft.replace("{n}", String(item.left)) : "";
  const image = imageOf(item.banner, locale);
  const when = nextSession(item);
  return (
    <li className={cn("group relative flex h-full flex-col overflow-hidden rounded-card border bg-white shadow-soft transition-shadow hover:shadow-lift", item.featured ? "border-gold-500 ring-2 ring-gold-500" : "border-line")}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
      ) : (
        <div aria-hidden className="aspect-[16/9] w-full bg-dots" />
      )}
      <div className="flex flex-1 flex-col p-6">
        <p className="flex items-center justify-between gap-3 text-xs font-semibold text-gold-600">
          <span>{EVENT_TYPE_LABELS[item.type][locale]}</span>
          {badge && <span className="rounded-full bg-sand px-2.5 py-1 text-coal-800">{badge}</span>}
        </p>
        <h3 className="mt-2 text-lg leading-snug font-semibold text-coal-900">
          <Link href={`/${locale}/su-kien/${item.event_code.toLowerCase()}`} className="after:absolute after:inset-0">
            {pick(item.name, locale)}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted">{pick(item.club.name, locale)}</p>
        <div className="mt-4 space-y-1.5 text-sm text-coal-700">
          <p className="flex gap-2">
            <CalendarDays className="mt-0.5 size-4 shrink-0 text-gold-600" aria-hidden /> {range(when.starts_at, when.ends_at, locale)}
          </p>
          <p className="flex gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-gold-600" aria-hidden /> {item.format === "online" ? t.online : item.location || t.venueTba}
          </p>
        </div>
      </div>
    </li>
  );
}
