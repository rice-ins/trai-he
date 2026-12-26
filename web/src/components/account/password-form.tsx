"use client";

import { useState, useTransition } from "react";
import type { Dictionary } from "@/i18n";
import { changePassword } from "@/app/(site)/[locale]/account-actions";
import { Alert, Field, inputClass, primaryButton } from "./form-bits";

export function PasswordForm({ t, errors }: { t: Dictionary["account"]["settingsForm"]; errors: Record<string, string> }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await changePassword(current, next);
          if (r.ok) {
            setCurrent("");
            setNext("");
          }
          setMsg(r.ok ? { ok: true, text: t.changed } : { ok: false, text: r.code === "invalid" ? t.wrong : (errors[r.code] ?? errors.server) });
        });
      }}
      className="max-w-md space-y-5"
    >
      <Field id="f-current" label={t.current}>
        <input id="f-current" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} />
      </Field>
      <Field id="f-next" label={t.next}>
        <input id="f-next" type="password" autoComplete="new-password" required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
      </Field>
      {msg && <Alert ok={msg.ok}>{msg.text}</Alert>}
      <button type="submit" disabled={pending} className={primaryButton}>
        {t.save}
      </button>
    </form>
  );
}
