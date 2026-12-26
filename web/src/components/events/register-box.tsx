"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { cancelEvent, registerEvent, registerGuest } from "@/app/(site)/[locale]/event-actions";
import { Alert, Field, inputClass, outlineButton, primaryButton } from "@/components/account/form-bits";

type Props = { code: string; locale: Locale; t: Dictionary["events"]; block: string; audience: "members" | "public"; needsApproval: boolean; signedIn: boolean; mine: string };

/** Khung đăng ký sự kiện: thành viên bấm 1 nút; khách điền tên và email nếu sự kiện mở cho công chúng */
export function RegisterBox({ code, locale, t, block, audience, needsApproval, signedIn, mine }: Props) {
  const router = useRouter();
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [guest, setGuest] = useState({ full_name: "", email: "", phone: "" });
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: true; status?: string } | { ok: false; code: string }>, after: (s: string) => void) =>
    start(async () => {
      setError("");
      const r = await fn();
      if (!r.ok) return setError(t.errors[r.code] ?? t.errors.server);
      after(r.status ?? "");
      router.refresh();
    });

  if (done) return <Alert ok>{t.done[done]}</Alert>;
  if (mine && mine !== "cancelled")
    return (
      <div className="space-y-4">
        <Alert ok={mine !== "rejected"}>{t.mine[mine]}</Alert>
        <div className="flex flex-wrap gap-3">
          <Link href={`/${locale}/tai-khoan/su-kien`} className={outlineButton}>
            {t.mySchedule}
          </Link>
          {mine !== "rejected" && !["ongoing", "ended"].includes(block) && (
            <button type="button" disabled={pending} className={outlineButton} onClick={() => window.confirm(t.confirmCancel) && run(() => cancelEvent(code), () => undefined)}>
              {t.cancelReg}
            </button>
          )}
        </div>
        {error && <Alert>{error}</Alert>}
      </div>
    );
  if (block) return <p className="text-coal-700">{t.block[block]}</p>;

  return (
    <div className="space-y-4">
      {needsApproval && <p className="text-sm text-muted">{t.needsApproval}</p>}
      {signedIn ? (
        <button type="button" disabled={pending} className={`${primaryButton} w-full`} onClick={() => run(() => registerEvent(code), setDone)}>
          {pending ? t.registering : t.register}
        </button>
      ) : (
        <>
          {audience === "members" && <p className="text-sm text-coal-700">{t.membersOnly}</p>}
          <Link href={`/${locale}/dang-nhap?next=${encodeURIComponent(`/${locale}/su-kien/${code.toLowerCase()}`)}`} className={`${primaryButton} w-full`}>
            {t.loginToRegister}
          </Link>
          {audience === "public" && (
            <form
              className="space-y-4 border-t border-line pt-5"
              onSubmit={(ev) => {
                ev.preventDefault();
                run(() => registerGuest(code, guest), setDone);
              }}
            >
              <p className="font-semibold text-coal-900">{t.guestIntro}</p>
              <Field id="g-name" label={t.fullName}>
                <input id="g-name" required maxLength={120} autoComplete="name" value={guest.full_name} onChange={(ev) => setGuest({ ...guest, full_name: ev.target.value })} className={inputClass} />
              </Field>
              <Field id="g-email" label={t.email}>
                <input id="g-email" type="email" required maxLength={200} autoComplete="email" value={guest.email} onChange={(ev) => setGuest({ ...guest, email: ev.target.value })} className={inputClass} />
              </Field>
              <Field id="g-phone" label={t.phone} optional={t.optional}>
                <input id="g-phone" type="tel" maxLength={18} autoComplete="tel" value={guest.phone} onChange={(ev) => setGuest({ ...guest, phone: ev.target.value })} className={inputClass} />
              </Field>
              <button disabled={pending} className={`${outlineButton} w-full`}>
                {pending ? t.registering : t.register}
              </button>
              <p className="text-xs text-muted">{t.guestNote}</p>
            </form>
          )}
        </>
      )}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
