import Link from "next/link";
import { notFound } from "next/navigation";
import { LOAN_LABELS } from "@clb/shared/domain/library";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { api } from "@/quan-tri/lib/api";
import { getMe } from "@/lib/account/session";
import type { MyLoan } from "@/lib/account/types";
import { cn } from "@/lib/utils/cn";
import { CancelButton } from "@/components/account/my-event";
import { day } from "@/components/projects/project-card";

/** Sách tôi đang mượn và đã mượn */
export default async function MyLoansPage({ params }: PageProps<"/[locale]/tai-khoan/thu-vien">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = getDictionary(locale);
  const t = d.account.myLoans;
  if (!(await getMe(locale))) return null;
  const rows = await api<MyLoan[]>("/api/me/library/loans");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-coal-900">{d.account.area.loans}</h1>
        <Link href={`/${locale}/thu-vien`} className="text-sm font-semibold text-coal-900 hover:underline">
          {t.find}
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-white p-6 text-muted">{t.none}</p>
      ) : (
        <ul className="divide-y divide-line rounded-card border border-line bg-white shadow-soft">
          {rows.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <Link href={`/${locale}/thu-vien/${l.item_id}`} className="font-semibold text-coal-900 hover:underline">
                  {l.title}
                </Link>
                <p className="text-sm text-muted">
                  {l.authors.join(", ")}
                  {l.status === "borrowed" && ` · ${t.due} ${day(l.due_date, locale)}`}
                  {l.comment && ` · ${l.comment}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", l.display_status === "overdue" ? "bg-red-50 text-red-700" : "bg-gold-100 text-gold-700")}>{LOAN_LABELS[l.display_status][locale]}</span>
                {l.status === "requested" && <CancelButton kind="loan" id={l.id} label={t.cancel} ask={`${t.cancel}?`} failed={d.library.errors.server} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
