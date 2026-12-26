import Link from "next/link";
import { notFound } from "next/navigation";
import { PROJECT_LABELS } from "@clb/shared/domain/project";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { api } from "@/quan-tri/lib/api";
import { getMe } from "@/lib/account/session";
import type { MyProject } from "@/lib/account/types";
import { day } from "@/components/projects/project-card";

/** Dự án tôi tham gia: vai trò, tiến độ nhiệm vụ của tôi. Trưởng dự án có lối sang trang quản lý dự án */
export default async function MyProjectsPage({ params }: PageProps<"/[locale]/tai-khoan/du-an">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).account;
  if (!(await getMe(locale))) return null;
  const rows = await api<MyProject[]>("/api/me/projects");
  const link = "text-sm font-semibold text-coal-900 underline-offset-4 hover:underline";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-coal-900">{t.area.projects}</h1>
      {rows.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-white p-6 text-muted">{t.work.noProjects}</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((p) => (
            <li key={p.id} className="rounded-card border border-line bg-white p-6 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-coal-900">{pick(p.name, locale)}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {p.project_code} · {p.club ? pick(p.club, locale) : ""} · {day(p.start_date, locale)} – {day(p.end_date, locale)}
                  </p>
                </div>
                <span className="inline-flex shrink-0 rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-gold-700">{PROJECT_LABELS[p.status][locale]}</span>
              </div>
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-coal-700">{p.goals}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-coal-800">
                <span>{p.role === "lead" ? t.work.youLead : `${t.work.leadBy}: ${p.lead}`}</span>
                <span>
                  {t.work.myTasks}: {p.my_done}/{p.my_tasks}
                </span>
                {p.my_tasks > p.my_done && (
                  <Link href={`/${locale}/tai-khoan/nhiem-vu`} className={link}>
                    {t.area.tasks}
                  </Link>
                )}
                {p.role === "lead" && (
                  <Link href={`/admin/du-an/${p.id}`} className={link}>
                    {t.work.manage}
                  </Link>
                )}
                {p.public && ["approved", "running", "reporting", "completed"].includes(p.status) && (
                  <Link href={`/${locale}/du-an/${p.project_code.toLowerCase()}`} className={link}>
                    {t.work.viewPublic}
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
