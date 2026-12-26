"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { borrowItem, sendReview } from "@/app/(site)/[locale]/event-actions";
import { Alert, inputClass, primaryButton } from "@/components/account/form-bits";
import { RatingInput } from "@/components/account/my-event";
import { day } from "@/components/projects/project-card";

type T = Dictionary["library"];

export function BorrowBox({ id, locale, t, left, loan, signedIn }: { id: string; locale: Locale; t: T; left: number; loan: { status: string; due_date: string } | null; signedIn: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (loan) return <Alert ok>{loan.status === "borrowed" ? `${t.borrowed} ${day(loan.due_date, locale)}` : t.requested}</Alert>;
  if (left <= 0) return <p className="text-sm text-muted">{t.out}</p>;
  if (!signedIn)
    return (
      <Link href={`/${locale}/dang-nhap?next=${encodeURIComponent(`/${locale}/thu-vien/${id}`)}`} className={`${primaryButton} w-full`}>
        {t.loginToBorrow}
      </Link>
    );
  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={pending}
        className={`${primaryButton} w-full`}
        onClick={() =>
          start(async () => {
            const r = await borrowItem(id);
            setError(r.ok ? "" : (t.errors[r.code] ?? t.errors.server));
            router.refresh();
          })
        }
      >
        {t.borrow}
      </button>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}

export function ReviewForm({ id, t, mine }: { id: string; t: T; mine: { rating: number; body: string; status: string } | null }) {
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [body, setBody] = useState(mine?.body ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await sendReview(id, rating, body);
          setMsg(r.ok ? { ok: true, text: t.reviewSent } : { ok: false, text: t.errors[r.code] ?? t.errors.server });
        });
      }}
    >
      <h3 className="font-semibold text-coal-900">{mine ? t.editReview : t.writeReview}</h3>
      {mine?.status === "pending" && !msg && <p className="text-sm text-muted">{t.reviewPending}</p>}
      <RatingInput name="rating" label={t.rating} value={rating} onChange={setRating} />
      <label className="block text-sm font-medium text-coal-900">
        {t.reviewBody}
        <textarea rows={4} maxLength={3000} value={body} onChange={(e) => setBody(e.target.value)} className={`${inputClass} mt-1.5`} />
      </label>
      <button disabled={pending} className={primaryButton}>
        {t.sendReview}
      </button>
      {msg && <Alert ok={msg.ok}>{msg.text}</Alert>}
    </form>
  );
}
