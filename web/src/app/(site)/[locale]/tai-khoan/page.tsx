import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getMe } from "@/lib/account/session";
import { StatusBadge } from "@/components/account/membership-list";
import { NoticeList } from "@/components/account/notice-list";

/** Dashboard thành viên (UI12): thông tin, các CLB, thông báo mới, tiến trình hoàn thiện hồ sơ */
export default async function AccountHome({ params }: PageProps<"/[locale]/tai-khoan">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { common, account } = getDictionary(locale);
  const t = account.area;
  const me = await getMe(locale);
  if (!me) return null;
  const base = `/${locale}/tai-khoan`;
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

      <p className="text-sm text-muted">{t.comingSoon}</p>
    </div>
  );
}
