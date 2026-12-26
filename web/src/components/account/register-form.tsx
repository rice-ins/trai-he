"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isMinor, registerSchema } from "@clb/shared/domain/member";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { registerMember } from "@/app/(site)/[locale]/account-actions";
import { cn } from "@/lib/utils/cn";
import { Alert, Field, inputClass, primaryButton } from "./form-bits";
import { ProfileFields, type ProfileValues } from "./profile-fields";

type ClubOption = { id: string; name: string; summary: string };
const emptyGuardian = { full_name: "", relationship: "", phone: "", email: "", consent: false };

/**
 * Form đăng ký thành viên (UI10, SRS 3.2A). Kiểm tra bằng đúng schema mà API dùng (shared/domain/member.ts);
 * lỗi hiện dưới từng ô theo ngôn ngữ đang xem. Dưới 18 tuổi → hiện thêm phần phụ huynh / người giám hộ.
 */
export function RegisterForm({ locale, t, errors, clubs, preselected, loginLabel, policyLabel }: { policyLabel: string; locale: Locale; t: Dictionary["account"]["register"]; errors: Record<string, string>; clubs: ClubOption[]; preselected: string[]; loginLabel: string }) {
  const router = useRouter();
  const [v, setV] = useState<ProfileValues>({ full_name: "", dob: "", phone: "", school: "", level: "", province: "", interests: [], bio: "" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [clubIds, setClubIds] = useState<string[]>(preselected);
  const [guardian, setGuardian] = useState(emptyGuardian);
  const [consent, setConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [pending, start] = useTransition();
  const minor = isMinor(v.dob);
  const err = (key: string) => (fieldErrors[key] ? (errors[fieldErrors[key]] ?? errors.invalid) : undefined);
  /** người dùng sửa ô nào thì bỏ lỗi của ô đó ngay (không đợi bấm Đăng ký lần nữa) */
  const clear = (...keys: string[]) => setFieldErrors((old) => (keys.some((k) => k in old) ? Object.fromEntries(Object.entries(old).filter(([k]) => !keys.includes(k))) : old));
  const setProfile = (p: Partial<ProfileValues>) => {
    setV((old) => ({ ...old, ...p }));
    clear(...Object.keys(p));
  };
  const setG = (p: Partial<typeof emptyGuardian>) => {
    setGuardian((old) => ({ ...old, ...p }));
    clear("guardian", ...Object.keys(p).map((k) => `guardian.${k}`));
  };
  const attrs = (key: string) => ({ id: `f-${key}`, "aria-invalid": !!err(key), "aria-describedby": err(key) ? `f-${key}-error` : undefined, className: inputClass });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFailure("");
    const input = { ...v, email, password, club_ids: clubIds, guardian: minor ? guardian : null, consent, locale };
    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) {
      const found: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] === "guardian" && issue.path[1] ? `guardian.${String(issue.path[1])}` : String(issue.path[0]);
        found[key] ??= issue.message;
      }
      setFieldErrors(found);
      // đưa con trỏ tới ô lỗi đầu tiên
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    setFieldErrors({});
    start(async () => {
      const r = await registerMember(input);
      if (r.ok) return router.push(`/${locale}/xac-thuc-email?email=${encodeURIComponent(parsed.data.email)}`);
      if (r.code === "emailTaken") setFieldErrors({ email: "emailTaken" });
      else if (r.code in errors && r.code !== "rate" && r.code !== "server") setFieldErrors({ [r.code === "clubs" ? "club_ids" : r.code]: r.code });
      setFailure(errors[r.code] ?? errors.server);
    });
  };

  const section = "rounded-card border border-line bg-white p-6 shadow-soft sm:p-8";
  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <section className={section}>
        <h2 className="text-xl font-semibold text-coal-900">{t.personal}</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <ProfileFields v={v} set={setProfile} err={err} t={t} locale={locale} part="personal" />
          <Field id="f-email" label={t.email} error={err("email")}>
            <input {...attrs("email")} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => (setEmail(e.target.value), clear("email"))} />
          </Field>
          <Field id="f-password" label={t.password} hint={t.passwordHint} error={err("password")} className="sm:col-span-2">
            <input {...attrs("password")} type="password" autoComplete="new-password" value={password} onChange={(e) => (setPassword(e.target.value), clear("password"))} />
          </Field>
        </div>
      </section>

      {minor && (
        <section className={cn(section, "border-gold-500")}>
          <h2 className="text-xl font-semibold text-coal-900">{t.guardianTitle}</h2>
          <p className="mt-1 text-sm text-muted">{t.guardianNote}</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field id="f-guardian.full_name" label={t.guardianName} error={err("guardian.full_name") ?? err("guardian")}>
              <input {...attrs("guardian.full_name")} value={guardian.full_name} onChange={(e) => setG({ full_name: e.target.value })} />
            </Field>
            <Field id="f-guardian.relationship" label={t.relationship} hint={t.relationshipHint} error={err("guardian.relationship")}>
              <input {...attrs("guardian.relationship")} value={guardian.relationship} onChange={(e) => setG({ relationship: e.target.value })} />
            </Field>
            <Field id="f-guardian.phone" label={t.guardianPhone} error={err("guardian.phone")}>
              <input {...attrs("guardian.phone")} type="tel" inputMode="tel" value={guardian.phone} onChange={(e) => setG({ phone: e.target.value })} />
            </Field>
            <Field id="f-guardian.email" label={t.guardianEmail} optional={t.optional} error={err("guardian.email")}>
              <input {...attrs("guardian.email")} type="email" inputMode="email" value={guardian.email} onChange={(e) => setG({ email: e.target.value })} />
            </Field>
          </div>
          <label className="mt-5 flex gap-3 text-sm leading-relaxed text-coal-800">
            <input type="checkbox" className="mt-1 size-4 shrink-0 accent-coal-900" checked={guardian.consent} aria-invalid={!!err("guardian.consent")} onChange={(e) => setG({ consent: e.target.checked })} />
            {t.guardianConsent}
          </label>
          {err("guardian.consent") && <p className="mt-1.5 text-sm text-red-600">{err("guardian.consent")}</p>}
        </section>
      )}

      <section className={section}>
        <h2 className="text-xl font-semibold text-coal-900">{t.schoolSection}</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <ProfileFields v={v} set={setProfile} err={err} t={t} locale={locale} part="school" />
        </div>
      </section>

      <section className={section}>
        <fieldset>
          <legend className="text-xl font-semibold text-coal-900">{t.clubsSection}</legend>
          <p className="mt-1 text-sm text-muted">{clubs.length ? t.clubsHint : t.noClubs}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {clubs.map((c) => {
              const on = clubIds.includes(c.id);
              return (
                <label key={c.id} className={cn("flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors", on ? "border-coal-900 bg-sand" : "border-line hover:border-coal-300")}>
                  <input type="checkbox" className="mt-1 size-4 shrink-0 accent-coal-900" checked={on} onChange={() => (setClubIds(on ? clubIds.filter((x) => x !== c.id) : [...clubIds, c.id]), clear("club_ids"))} />
                  <span>
                    <span className="block font-semibold text-coal-900">{c.name}</span>
                    {c.summary && <span className="mt-0.5 block text-sm text-muted">{c.summary}</span>}
                  </span>
                </label>
              );
            })}
          </div>
          {err("club_ids") && <p className="mt-3 text-sm text-red-600">{err("club_ids")}</p>}
        </fieldset>
      </section>

      <section className={section}>
        <h2 className="text-xl font-semibold text-coal-900">{t.aboutSection}</h2>
        <div className="mt-5 space-y-5">
          <ProfileFields v={v} set={setProfile} err={err} t={t} locale={locale} part="about" />
        </div>
      </section>

      <div className="space-y-4">
        <label className="flex gap-3 text-sm leading-relaxed text-coal-800">
          <input type="checkbox" className="mt-1 size-4 shrink-0 accent-coal-900" checked={consent} aria-invalid={!!err("consent")} onChange={(e) => (setConsent(e.target.checked), clear("consent"))} />
          <span>
            {t.consent}{" "}
            <a href={`/${locale}/chinh-sach`} target="_blank" className="font-semibold underline">
              {policyLabel}
            </a>
          </span>
        </label>
        {err("consent") && <p className="text-sm text-red-600">{err("consent")}</p>}
        {failure && <Alert>{failure}</Alert>}
        <div className="flex flex-wrap items-center gap-5">
          <button type="submit" disabled={pending || clubs.length === 0} className={primaryButton}>
            {pending ? t.submitting : t.submit}
          </button>
          <p className="text-sm text-muted">
            {t.haveAccount}{" "}
            <Link href={`/${locale}/dang-nhap`} className="font-semibold text-coal-900 underline">
              {loginLabel}
            </Link>
          </p>
        </div>
      </div>
    </form>
  );
}
