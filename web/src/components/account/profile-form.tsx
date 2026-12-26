"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { profileSchema } from "@clb/shared/domain/member";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { saveProfile } from "@/app/(site)/[locale]/account-actions";
import { Alert, outlineButton, primaryButton } from "./form-bits";
import { ProfileFields, type ProfileValues } from "./profile-fields";

/** Hồ sơ cá nhân (UI13): thành viên tự sửa thông tin của mình và đổi ảnh đại diện */
export function ProfileForm({ locale, initial, avatarUrl, t, r, errors }: { locale: Locale; initial: ProfileValues; avatarUrl: string; t: Dictionary["account"]["profileForm"]; r: Dictionary["account"]["register"]; errors: Record<string, string> }) {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [v, setV] = useState(initial);
  const [avatar, setAvatar] = useState(avatarUrl);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const err = (key: string) => (fieldErrors[key] ? (errors[fieldErrors[key]] ?? errors.invalid) : undefined);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const parsed = profileSchema.safeParse(v);
    if (!parsed.success) {
      setFieldErrors(Object.fromEntries(parsed.error.issues.reverse().map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setFieldErrors({});
    start(async () => {
      const res = await saveProfile({ ...v, locale });
      setMsg(res.ok ? { ok: true, text: t.saved } : { ok: false, text: errors[res.code] ?? errors.server });
      if (res.ok) router.refresh();
    });
  };

  async function upload(f: File) {
    setUploading(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("file", f);
      // /api/me/avatar được Next.js chuyển tiếp sang API kèm cookie đăng nhập
      const res = await fetch("/api/me/avatar", { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { avatar_url?: string };
      if (!res.ok || !json.avatar_url) return setMsg({ ok: false, text: t.avatarHint });
      setAvatar(json.avatar_url);
      router.refresh();
    } catch {
      setMsg({ ok: false, text: errors.server });
    } finally {
      setUploading(false);
    }
  }

  const section = "rounded-card border border-line bg-white p-6 shadow-soft sm:p-8";
  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <section className={`${section} flex flex-wrap items-center gap-5`}>
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="" className="size-20 rounded-full object-cover" />
        ) : (
          <span aria-hidden className="grid size-20 place-items-center rounded-full bg-gold-100 text-2xl font-semibold text-gold-700">
            {v.full_name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div>
          <p className="text-sm font-medium text-coal-900">{t.avatar}</p>
          <p className="mt-0.5 max-w-sm text-sm text-muted">{t.avatarHint}</p>
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <button type="button" disabled={uploading} onClick={() => file.current?.click()} className={`${outlineButton} mt-3`}>
            {uploading ? t.saving : t.changeAvatar}
          </button>
        </div>
      </section>
      <section className={section}>
        <h2 className="text-xl font-semibold text-coal-900">{r.personal}</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <ProfileFields v={v} set={(p) => setV((old) => ({ ...old, ...p }))} err={err} t={r} locale={locale} part="personal" />
        </div>
      </section>
      <section className={section}>
        <h2 className="text-xl font-semibold text-coal-900">{r.schoolSection}</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <ProfileFields v={v} set={(p) => setV((old) => ({ ...old, ...p }))} err={err} t={r} locale={locale} part="school" />
        </div>
      </section>
      <section className={section}>
        <h2 className="text-xl font-semibold text-coal-900">{r.aboutSection}</h2>
        <div className="mt-5 space-y-5">
          <ProfileFields v={v} set={(p) => setV((old) => ({ ...old, ...p }))} err={err} t={r} locale={locale} part="about" />
        </div>
      </section>
      {msg && <Alert ok={msg.ok}>{msg.text}</Alert>}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? t.saving : t.save}
      </button>
    </form>
  );
}
