"use client";

import { useRef, useState, useTransition } from "react";
import type { Dictionary } from "@/i18n";
import { Alert, Field, inputClass, primaryButton } from "@/components/account/form-bits";

export function ReportForm({ t, page }: { t: Dictionary["report"]; page: string }) {
  const requestId = useRef("");
  const [v, setV] = useState({ kind: "noi-dung", page, email: "", message: "", website: "" });
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });
  if (state?.ok) return <Alert ok>{state.text}</Alert>;
  return (
    <form
      noValidate
      className="space-y-5 rounded-card border border-line bg-white p-6 shadow-soft sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        requestId.current ||= crypto.randomUUID();
        start(async () => {
          const res = await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...v, request_id: requestId.current }) }).catch(() => null);
          const json = (await res?.json().catch(() => null)) as { ok?: boolean; code?: string } | null;
          setState(json?.ok ? { ok: true, text: t.sent } : { ok: false, text: t.errors[json?.code ?? "server"] ?? t.errors.server });
        });
      }}
    >
      <Field id="rp-kind" label={t.kind}>
        <select id="rp-kind" value={v.kind} onChange={set("kind")} className={inputClass}>
          {Object.entries(t.kinds).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field id="rp-page" label={t.page}>
        <input id="rp-page" maxLength={500} value={v.page} onChange={set("page")} className={inputClass} />
      </Field>
      <Field id="rp-message" label={t.message}>
        <textarea id="rp-message" rows={5} maxLength={3000} value={v.message} onChange={set("message")} className={inputClass} />
      </Field>
      <Field id="rp-email" label={t.email} hint={t.emailHint}>
        <input id="rp-email" type="email" autoComplete="email" maxLength={200} value={v.email} onChange={set("email")} className={inputClass} />
      </Field>
      <div aria-hidden className="absolute -left-[9999px] size-0 overflow-hidden">
        <input tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} />
      </div>
      {state && <Alert>{state.text}</Alert>}
      <button disabled={pending} className={primaryButton}>
        {t.send}
      </button>
    </form>
  );
}
