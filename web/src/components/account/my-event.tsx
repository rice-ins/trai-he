"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/i18n";
import { cancelEvent, cancelLoan, sendSurvey } from "@/app/(site)/[locale]/event-actions";
import { Alert, inputClass, outlineButton, primaryButton } from "./form-bits";

/** Nút hủy (đăng ký sự kiện / yêu cầu mượn sách), hỏi lại trước khi làm */
export function CancelButton({ kind, id, label, ask, failed }: { kind: "event" | "loan"; id: string; label: string; ask: string; failed: string }) {
  const router = useRouter();
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <button
        type="button"
        disabled={pending}
        className={outlineButton}
        onClick={() =>
          window.confirm(ask) &&
          start(async () => {
            const r = await (kind === "event" ? cancelEvent(id) : cancelLoan(id));
            setError(!r.ok);
            if (r.ok) router.refresh();
          })
        }
      >
        {label}
      </button>
      {error && <Alert>{failed}</Alert>}
    </>
  );
}

/** Khảo sát sau sự kiện: 1–5 và góp ý */
export function SurveyForm({ code, t, failed }: { code: string; t: Dictionary["account"]["myEvents"]; failed: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  return (
    <form
      className="mt-5 space-y-4 rounded-xl bg-sand p-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await sendSurvey(code, rating, comment);
          setError(!r.ok);
          if (r.ok) router.refresh();
        });
      }}
    >
      <p className="font-semibold text-coal-900">{t.survey}</p>
      <RatingInput name={`r-${code}`} label={t.surveyRating} value={rating} onChange={setRating} />
      <label className="block text-sm font-medium text-coal-900">
        {t.surveyComment}
        <textarea rows={2} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} className={`${inputClass} mt-1.5`} />
      </label>
      <button disabled={pending || !rating} className={primaryButton}>
        {t.surveySend}
      </button>
      {error && <Alert>{failed}</Alert>}
    </form>
  );
}

/** Chọn điểm 1–5 (dùng được bằng bàn phím vì là nhóm radio) */
export function RatingInput({ name, label, value, onChange }: { name: string; label: string; value: number; onChange: (n: number) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-coal-900">{label}</legend>
      <div className="mt-2 flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="peer sr-only" />
            <span className="grid size-11 place-items-center rounded-full border border-line bg-white font-semibold text-coal-900 peer-checked:border-gold-500 peer-checked:bg-gold-500 peer-focus-visible:ring-2 peer-focus-visible:ring-coal-900">{n}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
