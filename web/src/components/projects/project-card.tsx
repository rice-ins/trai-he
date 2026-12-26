import Link from "next/link";
import { PROJECT_LABELS, type ProjectStatus } from "@clb/shared/domain/project";
import { t as pick } from "@clb/shared/domain/roles";
import type { Locale } from "@/i18n/config";
import type { PublicProject } from "@/lib/projects";
import { cn } from "@/lib/utils/cn";

const tone: Partial<Record<ProjectStatus, string>> = { approved: "bg-sand text-coal-800", running: "bg-gold-100 text-gold-700", reporting: "bg-gold-100 text-gold-700", completed: "bg-green-100 text-green-800" };
/** Ngày dạng số theo ngôn ngữ, từ chuỗi YYYY-MM-DD */
export const day = (d: string, locale: Locale) => (d ? new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`)) : "");

export function ProjectStatusBadge({ status, locale }: { status: ProjectStatus; locale: Locale }) {
  return <span className={cn("inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap", tone[status] ?? "bg-sand text-coal-800")}>{PROJECT_LABELS[status][locale]}</span>;
}

/** Thẻ dự án trên trang công khai */
export function ProjectCard({ item, locale }: { item: PublicProject; locale: Locale }) {
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-card border border-line bg-white p-6 shadow-soft transition hover:shadow-lift">
      {item.cover && (
        <div className="-mx-6 -mt-6 mb-5 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.cover} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        </div>
      )}
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted uppercase">{item.club ? pick(item.club.name, locale) : ""}</p>
        <ProjectStatusBadge status={item.status} locale={locale} />
      </div>
      <h3 className="mt-3 text-xl font-semibold text-coal-900">
        <Link href={`/${locale}/du-an/${item.project_code.toLowerCase()}`} className="after:absolute after:inset-0 after:rounded-card">
          {pick(item.name, locale)}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-coal-700">{item.goals}</p>
      <p className="mt-4 text-sm text-muted">
        {day(item.start_date, locale)} – {day(item.end_date, locale)}
      </p>
    </li>
  );
}
