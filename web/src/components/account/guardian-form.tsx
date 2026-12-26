"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/i18n";
import { saveGuardian } from "@/app/(site)/[locale]/account-actions";
import { Alert, Field, inputClass, outlineButton, primaryButton } from "./form-bits";

type Guardian = { full_name: string; relationship: string; phone: string; email: string };

/** Thông tin phụ huynh / người giám hộ: xem, thêm, sửa. Mỗi lần lưu phải có sự đồng ý của phụ huynh */
export function GuardianForm({ initial, minor, t, r, errors }: { initial: Guardian | null; minor: boolean; t: Dictionary["account"]["profileForm"]; r: Dictionary["account"]["register"]; errors: Record<string, string> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ full_name: initial?.full_name ?? "", relationship: initial?.relationship ?? "", phone: initial?.phone ?? "", email: initial?.email ?? "", consent: false });
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (!initial && !minor) return null;
  const rows: [keyof Guardian, string, string][] = [["full_name", r.guardianName, "text"], ["relationship", r.relationship, "text"], ["phone", r.guardianPhone, "tel"], ["email", r.guardianEmail, "email"]];
  return (
    <section className="rounded-card border border-line bg-white p-6 shadow-soft sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-coal-900">{r.guardianTitle}</h2>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className={outlineButton}>
            {initial ? t.guardianEdit : t.guardianAdd}
          </button>
        )}
      </div>
      {!open ? (
        initial && (
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            {rows.filter(([k]) => initial[k]).map(([k, label]) => (
              <div key={k}>
                <dt className="text-muted">{label}</dt>
                <dd className="font-medium text-coal-900">{initial[k]}</dd>
              </div>
            ))}
          </dl>
        )
      ) : (
        <form
          className="mt-4 grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await saveGuardian(v);
              if (!res.ok) return setError(errors[res.code] ?? errors.server);
              setError("");
              setOpen(false);
              setV({ ...v, consent: false });
              router.refresh();
            });
          }}
        >
          <p className="text-sm text-muted sm:col-span-2">{t.guardianNote}</p>
          {rows.map(([k, label, type]) => (
            <Field key={k} id={`gd-${k}`} label={label} optional={k === "email" ? r.optional : undefined}>
              <input id={`gd-${k}`} type={type} required={k !== "email"} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={inputClass} />
            </Field>
          ))}
          <label className="flex gap-3 text-sm leading-relaxed text-coal-800 sm:col-span-2">
            <input type="checkbox" checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} className="mt-1 size-4 shrink-0 accent-coal-900" />
            {r.guardianConsent}
          </label>
          {error && (
            <div className="sm:col-span-2">
              <Alert>{error}</Alert>
            </div>
          )}
          <div className="flex gap-3 sm:col-span-2">
            <button disabled={pending} className={primaryButton}>
              {t.guardianSave}
            </button>
            <button type="button" onClick={() => setOpen(false)} className={outlineButton}>
              {t.cancel}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
