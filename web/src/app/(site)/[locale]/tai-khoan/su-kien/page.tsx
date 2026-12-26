import Link from "next/link";
import { notFound } from "next/navigation";
import { EVENT_LABELS, REGISTRATION_LABELS } from "@clb/shared/domain/event";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { api } from "@/quan-tri/lib/api";
import { getMe } from "@/lib/account/session";
import type { MyEvent } from "@/lib/account/types";
import { range } from "@/lib/utils/event-time";
import { CancelButton, SurveyForm } from "@/components/account/my-event";
import { outlineButton } from "@/components/account/form-bits";

/** Sự kiện tôi đã đăng ký: trạng thái, link họp, hủy, khảo sát */
export default async function MyEventsPage({ params }: PageProps<"/[locale]/tai-khoan/su-kien">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = getDictionary(locale);
  const t = d.account.myEvents;
  if (!(await getMe(locale))) return null;
  const rows = await api<MyEvent[]>("/api/me/events");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-coal-900">{d.account.area.events}</h1>
        <Link href={`/${locale}/su-kien`} className="text-sm font-semibold text-coal-900 hover:underline">
          {t.find}
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-white p-6 text-muted">{t.none}</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((e) => (
            <li key={e.event_code} className="rounded-card border border-line bg-white p-6 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-coal-900">
                    <Link href={`/${locale}/su-kien/${e.event_code.toLowerCase()}`} className="hover:underline">
                      {pick(e.name, locale)}
                    </Link>
                  </h2>
                  <p className="mt-1 text-sm text-muted">{range(e.starts_at, e.ends_at, locale)}</p>
                  <p className="text-sm text-muted">{e.format === "online" ? d.events.online : e.location}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {e.event_status !== "approved" && <span className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-coal-800">{EVENT_LABELS[e.event_status][locale]}</span>}
                  <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-gold-700">{e.attended_at ? t.attended : REGISTRATION_LABELS[e.status][locale]}</span>
                </div>
              </div>
              {e.comment && <p className="mt-3 text-sm text-coal-700">{e.comment}</p>}
              <div className="mt-4 flex flex-wrap gap-3 empty:hidden">
                {e.meeting_url && (
                  <a href={e.meeting_url} target="_blank" rel="noopener noreferrer" className={outlineButton}>
                    {t.join}
                  </a>
                )}
                {e.can_cancel && <CancelButton kind="event" id={e.event_code} label={t.cancel} ask={d.events.confirmCancel} failed={d.events.errors.server} />}
              </div>
              {e.can_survey && <SurveyForm code={e.event_code} t={t} failed={d.events.errors.server} />}
              {e.surveyed && <p className="mt-4 text-sm text-green-700">{t.surveyDone}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
