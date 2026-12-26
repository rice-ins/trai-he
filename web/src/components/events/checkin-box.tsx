"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { checkin } from "@/app/(site)/[locale]/event-actions";
import { Alert, outlineButton, primaryButton } from "@/components/account/form-bits";

/** Xác nhận điểm danh: hiện rõ tài khoản đang dùng rồi mới ghi, tránh điểm danh nhầm khi dùng chung điện thoại */
export function CheckinBox({ token, account, locale, t }: { token: string; account: string; locale: Locale; t: Dictionary["checkin"] }) {
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  if (state?.ok)
    return (
      <div className="space-y-5">
        <Alert ok>{state.text}</Alert>
        <Link href={`/${locale}/tai-khoan/su-kien`} className={outlineButton}>
          {t.mySchedule}
        </Link>
      </div>
    );
  return (
    <div className="space-y-5">
      <p className="text-coal-700">
        {t.ask} <span className="font-semibold text-coal-900">{account}</span>
      </p>
      <button
        type="button"
        disabled={pending}
        className={`${primaryButton} w-full`}
        onClick={() =>
          start(async () => {
            const r = await checkin(token);
            setState(r.ok ? { ok: true, text: r.already ? t.already : t.success } : { ok: false, text: t.errors[r.code] ?? t.errors.server });
          })
        }
      >
        {t.confirm}
      </button>
      {state && <Alert>{state.text}</Alert>}
    </div>
  );
}
