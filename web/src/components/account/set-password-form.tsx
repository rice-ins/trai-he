"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { setMemberPassword } from "@/app/(site)/[locale]/account-actions";
import { Alert, Field, inputClass, primaryButton } from "./form-bits";

export function SetPasswordForm({ token, locale, t }: { token: string; locale: Locale; t: Dictionary["setPassword"] }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [failed, setFailed] = useState(!token);
  const [pending, start] = useTransition();
  if (failed)
    return (
      <div className="space-y-5">
        <Alert>{t.invalid}</Alert>
        <Link href={`/${locale}/dang-nhap`} className="font-semibold underline">
          {t.toLogin}
        </Link>
      </div>
    );
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await setMemberPassword(token, password);
          if (!r.ok) return setFailed(true);
          router.replace(`/${locale}/tai-khoan`);
          router.refresh();
        });
      }}
    >
      <Field id="sp-password" label={t.label} hint={t.hint}>
        <input id="sp-password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
      </Field>
      <button disabled={pending} className={`${primaryButton} w-full`}>
        {t.save}
      </button>
    </form>
  );
}
