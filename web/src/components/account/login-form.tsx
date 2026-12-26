"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { forgotMemberPassword, loginMember } from "@/app/(site)/[locale]/account-actions";
import { Alert, Field, inputClass, primaryButton } from "./form-bits";

/** Đăng nhập khu thành viên (UI11). Tài khoản chưa xác thực email → chuyển sang bước nhập mã */
export function MemberLoginForm({ locale, next, t, errors, registerLabel }: { locale: Locale; next: string; t: Dictionary["account"]["login"]; errors: Record<string, string>; registerLabel: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await loginMember(email.trim(), password);
      if (r.ok) {
        router.replace(next);
        return router.refresh();
      }
      if (r.code === "unverified") return router.push(`/${locale}/xac-thuc-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
      setMsg({ ok: false, text: errors[r.code] ?? errors.server });
    });
  };
  const forgot = () => {
    if (!email.trim()) return setMsg({ ok: false, text: t.enterEmail });
    start(async () => {
      const r = await forgotMemberPassword(email.trim());
      setMsg(r.ok ? { ok: true, text: t.forgotSent } : { ok: false, text: errors[r.code] ?? errors.server });
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field id="f-email" label={t.email}>
        <input id="f-email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
      </Field>
      <Field id="f-password" label={t.password}>
        <input id="f-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
      </Field>
      {msg && <Alert ok={msg.ok}>{msg.text}</Alert>}
      <button type="submit" disabled={pending} className={`${primaryButton} w-full`}>
        {t.submit}
      </button>
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <button type="button" onClick={forgot} disabled={pending} className="text-muted underline hover:text-coal-900 disabled:opacity-60">
          {t.forgot}
        </button>
        <span className="text-muted">
          {t.noAccount}{" "}
          <Link href={`/${locale}/dang-ky`} className="font-semibold text-coal-900 underline">
            {registerLabel}
          </Link>
        </span>
      </div>
    </form>
  );
}
