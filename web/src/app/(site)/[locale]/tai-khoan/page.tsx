import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { api } from "@/quan-tri/lib/api";
import { getMe } from "@/lib/account/session";
import { range } from "@/lib/utils/event-time";
import type { Portfolio } from "@/lib/account/portfolio";
import type { MyEvent, MyProject, MyTask } from "@/lib/account/types";
import { TaskBadge } from "@/components/account/task-card";
import { day } from "@/components/projects/project-card";
import { StatusBadge } from "@/components/account/membership-list";
import { NoticeList } from "@/components/account/notice-list";

/** Dashboard thành viên (UI12): thông tin, các CLB, thông báo mới, tiến trình hoàn thiện hồ sơ */
export default async function AccountHome({ params }: PageProps<"/[locale]/tai-khoan">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { common, account, portfolio: pf } = getDictionary(locale);
  const t = account.area;
  const me = await getMe(locale);
  if (!me) return null;
  const base = `/${locale}/tai-khoan`;
  const [tasks, projects, events, portfolio] = await Promise.all([api<MyTask[]>("/api/me/tasks"), api<MyProject[]>("/api/me/projects"), api<MyEvent[]>("/api/me/events"), api<Portfolio>("/api/me/portfolio")]);
  const verified = portfolio.items.filter((i) => i.status === "verified").length;
  const waiting = portfolio.items.filter((i) => i.status === "submitted" || i.status === "under_review");
  const soon = events.filter((e) => (e.event_status === "approved" || e.event_status === "ongoing") && (e.status === "confirmed" || e.status === "pending")).reverse();
  const running = projects.filter((p) => p.status !== "completed");
  const card = "rounded-card border border-line bg-white p-6 shadow-soft";

  return (
    <div className="space-y-6">
      <section className={`${card} flex flex-wrap items-center gap-5`}>
        {me.profile.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={me.profile.avatar_url} alt="" className="size-16 rounded-full object-cover" />
        ) : (
          <span aria-hidden className="grid size-16 place-items-center rounded-full bg-gold-100 text-xl font-semibold text-gold-700">
            {me.profile.full_name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold text-coal-900">
            {t.hello}, {me.profile.full_name}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {t.memberCode}: <span className="font-semibold text-coal-900">{me.profile.member_code}</span> · {me.profile.school}
          </p>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-coal-900">{t.clubs}</h2>
            <Link href={`${base}/cau-lac-bo`} className="inline-flex items-center gap-1 text-sm font-semibold text-coal-900 hover:underline">
              {common.readMore} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {me.memberships.length === 0 ? (
            <p className="mt-4 text-muted">{t.noClubs}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {me.memberships.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate font-medium text-coal-800">{m.club ? pick(m.club.name, locale) : "—"}</span>
                  <StatusBadge status={m.status} locale={locale} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={card}>
          <h2 className="text-lg font-semibold text-coal-900">{t.completeness}</h2>
          <p className="mt-3 font-display text-4xl font-semibold text-coal-900">{me.completeness}%</p>
          <div role="progressbar" aria-valuenow={me.completeness} aria-valuemin={0} aria-valuemax={100} aria-label={t.completeness} className="mt-3 h-2 overflow-hidden rounded-full bg-sand">
            <div className="h-full rounded-full bg-gold-500" style={{ width: `${me.completeness}%` }} />
          </div>
          {me.completeness < 100 && (
            <Link href={`${base}/ho-so`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-coal-900 hover:underline">
              {t.completeProfile} <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </section>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-coal-900">{account.work.openTasks}</h2>
            <Link href={`${base}/nhiem-vu`} className="inline-flex items-center gap-1 text-sm font-semibold text-coal-900 hover:underline">
              {common.readMore} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {tasks.length === 0 ? (
            <p className="mt-4 text-muted">{account.work.noTasks}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {tasks.slice(0, 5).map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-coal-800">{k.title}</span>
                    <span className="text-xs text-muted">
                      {account.work.due} {day(k.due_date, locale)}
                    </span>
                  </span>
                  <TaskBadge status={k.display_status} locale={locale} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-coal-900">{account.work.runningProjects}</h2>
            <Link href={`${base}/du-an`} className="inline-flex items-center gap-1 text-sm font-semibold text-coal-900 hover:underline">
              {common.readMore} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {running.length === 0 ? (
            <p className="mt-4 text-muted">{account.work.noProjects}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {running.slice(0, 5).map((p) => (
                <li key={p.id} className="truncate font-medium text-coal-800">
                  {pick(p.name, locale)}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-coal-900">{pf.title}</h2>
          <Link href={`${base}/ho-so-nang-luc`} className="inline-flex items-center gap-1 text-sm font-semibold text-coal-900 hover:underline">
            {common.readMore} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-3">
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{pf.progress}</dt>
            <dd className="font-display text-3xl font-semibold text-coal-900">
              {verified}/{portfolio.items.length}
            </dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{pf.waiting}</dt>
            <dd className="font-display text-3xl font-semibold text-coal-900">{waiting.length}</dd>
          </div>
        </dl>
      </section>

      {soon.length > 0 && (
        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-coal-900">{t.events}</h2>
            <Link href={`${base}/su-kien`} className="inline-flex items-center gap-1 text-sm font-semibold text-coal-900 hover:underline">
              {common.readMore} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-4 space-y-3">
            {soon.slice(0, 5).map((e) => (
              <li key={e.event_code}>
                <Link href={`/${locale}/su-kien/${e.event_code.toLowerCase()}`} className="font-medium text-coal-800 hover:underline">
                  {pick(e.name, locale)}
                </Link>
                <p className="text-xs text-muted">{range(e.starts_at, e.ends_at, locale)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-coal-900">
            {t.newNotifications} {me.unread > 0 && <span className="text-sm font-normal text-muted">({me.unread} {t.unread})</span>}
          </h2>
          <Link href={`${base}/thong-bao`} className="text-sm font-semibold text-coal-900 hover:underline">
            {t.notifications}
          </Link>
        </div>
        {me.notifications.length === 0 ? <p className={`${card} text-muted`}>{t.noNotifications}</p> : <NoticeList items={me.notifications} locale={locale} />}
      </section>

    </div>
  );
}
