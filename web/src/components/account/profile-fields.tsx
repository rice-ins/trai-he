"use client";

import { INTEREST_LABELS, INTERESTS, LEVEL_LABELS, LEVELS, PROVINCES } from "@clb/shared/domain/member";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";
import { Field, inputClass } from "./form-bits";

export type ProfileValues = { full_name: string; dob: string; phone: string; school: string; level: string; province: string; interests: string[]; bio: string };
type R = Dictionary["account"]["register"];

/** Các ô hồ sơ cá nhân — dùng chung cho form đăng ký và trang sửa hồ sơ */
export function ProfileFields({ v, set, err, t, locale, part }: { v: ProfileValues; set: (patch: Partial<ProfileValues>) => void; err: (key: string) => string | undefined; t: R; locale: Locale; part: "personal" | "school" | "about" }) {
  const attrs = (key: string) => ({ id: `f-${key}`, "aria-invalid": !!err(key), "aria-describedby": err(key) ? `f-${key}-error` : undefined, className: inputClass });
  if (part === "personal") {
    return (
      <>
        <Field id="f-full_name" label={t.fullName} error={err("full_name")}>
          <input {...attrs("full_name")} autoComplete="name" value={v.full_name} onChange={(e) => set({ full_name: e.target.value })} />
        </Field>
        <Field id="f-dob" label={t.dob} error={err("dob")}>
          <input {...attrs("dob")} type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} value={v.dob} onChange={(e) => set({ dob: e.target.value })} />
        </Field>
        <Field id="f-phone" label={t.phone} optional={t.optional} error={err("phone")}>
          <input {...attrs("phone")} type="tel" inputMode="tel" autoComplete="tel" value={v.phone} onChange={(e) => set({ phone: e.target.value })} />
        </Field>
      </>
    );
  }
  if (part === "school") {
    return (
      <>
        <Field id="f-school" label={t.school} error={err("school")} className="sm:col-span-2">
          <input {...attrs("school")} autoComplete="organization" value={v.school} onChange={(e) => set({ school: e.target.value })} />
        </Field>
        <Field id="f-level" label={t.level} error={err("level")}>
          <select {...attrs("level")} value={v.level} onChange={(e) => set({ level: e.target.value })}>
            <option value="">{t.choose}</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABELS[l][locale]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="f-province" label={t.province} error={err("province")}>
          <select {...attrs("province")} autoComplete="address-level1" value={v.province} onChange={(e) => set({ province: e.target.value })}>
            <option value="">{t.choose}</option>
            {PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </Field>
      </>
    );
  }
  return (
    <>
      <fieldset>
        <legend className="text-sm font-medium text-coal-900">
          {t.interests} <span className="font-normal text-muted">({t.optional})</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {INTERESTS.map((i) => {
            const on = v.interests.includes(i);
            return (
              <label key={i} className={cn("cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-500", on ? "border-coal-900 bg-coal-900 text-white" : "border-line bg-white text-coal-800 hover:border-coal-300")}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => set({ interests: on ? v.interests.filter((x) => x !== i) : [...v.interests, i] })} />
                {INTEREST_LABELS[i][locale]}
              </label>
            );
          })}
        </div>
      </fieldset>
      <Field id="f-bio" label={t.bio} optional={t.optional} error={err("bio")}>
        <textarea {...attrs("bio")} rows={4} maxLength={1500} value={v.bio} onChange={(e) => set({ bio: e.target.value })} className={cn(inputClass, "resize-y")} />
      </Field>
    </>
  );
}
