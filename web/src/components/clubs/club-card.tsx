import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { Club } from "@/lib/clubs";
import { Badge } from "@/components/ui/badge";

/** Trạng thái tuyển thành viên của 1 CLB */
export function ClubStatus({ club, t }: { club: Club; t: Dictionary }) {
  if (club.status === "paused") return <Badge tone="navy">{t.clubs.paused}</Badge>;
  return club.recruiting ? <Badge tone="gold">{t.clubs.recruiting}</Badge> : <Badge tone="navy">{t.clubs.notRecruiting}</Badge>;
}

/** Thẻ CLB: cả thẻ bấm được, dẫn tới trang chi tiết */
export function ClubCard({ club, locale, t }: { club: Club; locale: Locale; t: Dictionary }) {
  const summary = pick(club.summary, locale);
  return (
    <li className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-white p-6 shadow-soft transition-shadow hover:shadow-lift">
      {club.cover && (
        <div className="-mx-6 -mt-6 mb-5 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={club.cover} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        </div>
      )}
      <div className="flex items-start justify-between gap-3">
        {club.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={club.logo} alt="" className="size-12 rounded-xl object-cover" />
        ) : (
          <span aria-hidden className={club.cover ? "sr-only" : "grid size-12 place-items-center rounded-xl bg-gold-500 text-sm font-bold text-coal-950"}>
            {club.club_code.replace(/\D/g, "") || club.club_code.slice(0, 2)}
          </span>
        )}
        <ClubStatus club={club} t={t} />
      </div>
      <h3 className="mt-3 text-xl font-semibold text-coal-900">
        <Link href={`/${locale}/cau-lac-bo/${club.slug}`} className="after:absolute after:inset-0 after:rounded-card">
          {pick(club.name, locale)}
        </Link>
      </h3>
      {summary && <p className="mt-2 text-sm leading-relaxed text-muted">{summary}</p>}
      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-coal-900">
        {t.common.readMore} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </li>
  );
}
