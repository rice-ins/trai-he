"use client";

import { useState, useTransition } from "react";
import { MEMBERSHIP_ACTION_LABELS, MEMBERSHIP_LABELS, membershipActionsFor } from "@clb/shared/domain/member";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { Membership } from "@/lib/account/types";
import { joinClub, membershipAction } from "@/app/(site)/[locale]/account-actions";
import { cn } from "@/lib/utils/cn";
import { Alert, inputClass, outlineButton } from "./form-bits";

export const statusTone: Record<string, string> = {
  pending: "bg-gold-100 text-gold-700",
  need_info: "bg-amber-100 text-amber-800",
  rejected: "bg-red-50 text-red-700",
  active: "bg-green-100 text-green-800",
  suspended: "bg-coal-100 text-coal-700",
  left: "bg-coal-100 text-coal-500",
};

export function StatusBadge({ status, locale }: { status: Membership["status"]; locale: Locale }) {
  return <span className={cn("inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap", statusTone[status])}>{MEMBERSHIP_LABELS[status][locale]}</span>;
}

type T = Dictionary["account"]["myClubs"];

/** Các CLB của tôi (yêu cầu + trạng thái + lời nhắn của ban chủ nhiệm) và thao tác được phép ở từng trạng thái */
export function MembershipList({ items, open, locale, t, errors }: { items: Membership[]; open: { id: string; name: string; summary: string }[]; locale: Locale; t: T; errors: Record<string, string> }) {
  const [pending, start] = useTransition();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const run = (fn: () => Promise<{ ok: true } | { ok: false; code: string }>) =>
    start(async () => {
      setFailure("");
      const r = await fn();
      if (!r.ok) setFailure(errors[r.code] ?? errors.server);
    });
  const day = (d: string) => new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", { dateStyle: "medium" }).format(new Date(d));

  return (
    <div className="space-y-8">
      {failure && <Alert>{failure}</Alert>}
      <ul className="space-y-4">
        {items.map((m) => {
          const actions = membershipActionsFor(m.status, "owner");
          return (
            <li key={m.id} className="rounded-card border border-line bg-white p-6 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-coal-900">{m.club ? pick(m.club.name, locale) : "—"}</h3>
                  <p className="mt-0.5 text-sm text-muted">
                    {t.requestedAt}: {day(m.requested_at)}
                  </p>
                </div>
                <StatusBadge status={m.status} locale={locale} />
              </div>
              {m.last_comment && ["need_info", "rejected", "suspended", "left"].includes(m.status) && (
                <div className="mt-4 rounded-xl bg-sand p-4 text-sm">
                  <p className="font-semibold text-coal-900">{t.staffNote}</p>
                  <p className="mt-1 whitespace-pre-line text-coal-700">{m.last_comment}</p>
                </div>
              )}
              {actions.includes("resubmit") && (
                <div className="mt-4">
                  <label htmlFor={`note-${m.id}`} className="text-sm font-medium text-coal-900">
                    {t.noteLabel}
                  </label>
                  <textarea id={`note-${m.id}`} rows={3} maxLength={1000} value={notes[m.id] ?? ""} onChange={(e) => setNotes({ ...notes, [m.id]: e.target.value })} className={cn(inputClass, "mt-1.5 resize-y")} />
                </div>
              )}
              {actions.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {actions.map((a) => (
                    <button
                      key={a}
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        if (a === "leave" && !window.confirm(t.confirmLeave)) return;
                        run(() => membershipAction(m.id, a as "resubmit" | "leave" | "reapply", notes[m.id] ?? ""));
                      }}
                      className={cn(outlineButton, a === "leave" && "border-transparent text-muted hover:border-red-200 hover:text-red-700")}
                    >
                      {MEMBERSHIP_ACTION_LABELS[a][locale]}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <section>
        <h2 className="text-xl font-semibold text-coal-900">{t.joinTitle}</h2>
        {open.length === 0 ? (
          <p className="mt-3 text-muted">{t.noneOpen}</p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {open.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-4 rounded-xl border border-line bg-white p-4">
                <div className="min-w-0">
                  <p className="font-semibold text-coal-900">{c.name}</p>
                  {c.summary && <p className="mt-0.5 line-clamp-2 text-sm text-muted">{c.summary}</p>}
                </div>
                <button type="button" disabled={pending} onClick={() => run(() => joinClub(c.id))} className={cn(outlineButton, "shrink-0")}>
                  {t.join}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
