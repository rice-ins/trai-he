"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { resendCode, verifyEmail } from "@/app/(site)/[locale]/account-actions";
import { Alert, Field, inputClass, primaryButton } from "./form-bits";

/** Nhập mã 6 số gửi qua email → kích hoạt tài khoản và vào thẳng khu thành viên */
export function VerifyForm({ locale, email, t, errors }: { locale: Locale; email: string; t: Dictionary["account"]["verify"]; errors: Record<string, string> }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await verifyEmail(email, code);
      if (!r.ok) return setMsg({ ok: false, text: errors[r.code] ?? errors.server });
      router.replace(`/${locale}/tai-khoan`);
      router.refresh();
    });
  };
  const resend = () =>
    start(async () => {
      const r = await resendCode(email);
      setMsg(r.ok ? { ok: true, text: t.resent } : { ok: false, text: errors[r.code] ?? errors.server });
    });

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field id="f-code" label={t.code} hint={t.hint}>
        <input
          id="f-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className={`${inputClass} text-center font-mono text-2xl tracking-[0.5em]`}
        />
      </Field>
      {msg && <Alert ok={msg.ok}>{msg.text}</Alert>}
      <button type="submit" disabled={pending || code.length !== 6} className={`${primaryButton} w-full`}>
        {t.submit}
      </button>
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <button type="button" onClick={resend} disabled={pending} className="font-semibold text-coal-900 underline disabled:opacity-60">
          {t.resend}
        </button>
        <Link href={`/${locale}/dang-ky`} className="text-muted hover:text-coal-900">
          {t.wrongEmail}
        </Link>
      </div>
    </form>
  );
}
