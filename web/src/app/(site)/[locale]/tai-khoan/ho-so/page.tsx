import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getMe } from "@/lib/account/session";
import { ProfileForm } from "@/components/account/profile-form";

/** Hồ sơ cá nhân (UI13) */
export default async function ProfilePage({ params }: PageProps<"/[locale]/tai-khoan/ho-so">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).account;
  const me = await getMe(locale);
  if (!me) return null;
  const p = me.profile;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-coal-900">{t.area.profile}</h1>
        <p className="mt-1 text-sm text-muted">
          {me.email} · {t.profileForm.emailNote}
        </p>
      </div>
      <ProfileForm
        locale={locale}
        t={t.profileForm}
        r={t.register}
        errors={t.errors}
        avatarUrl={p.avatar_url}
        initial={{ full_name: p.full_name, dob: p.dob, phone: p.phone, school: p.school, level: p.level, province: p.province, interests: p.interests, bio: p.bio }}
      />
      {me.guardian && (
        <section className="rounded-card border border-line bg-white p-6 shadow-soft sm:p-8">
          <h2 className="text-xl font-semibold text-coal-900">{t.register.guardianTitle}</h2>
          <p className="mt-1 text-sm text-muted">{t.profileForm.guardianNote}</p>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            {[
              [t.register.guardianName, me.guardian.full_name],
              [t.register.relationship, me.guardian.relationship],
              [t.register.guardianPhone, me.guardian.phone],
              [t.register.guardianEmail, me.guardian.email],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-medium text-coal-900">{v}</dd>
                </div>
              ))}
          </dl>
        </section>
      )}
    </div>
  );
}
