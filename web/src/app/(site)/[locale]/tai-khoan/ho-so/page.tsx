import { notFound } from "next/navigation";
import { isMinor } from "@clb/shared/domain/member";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getMe } from "@/lib/account/session";
import { GuardianForm } from "@/components/account/guardian-form";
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
      <GuardianForm initial={me.guardian} minor={isMinor(p.dob)} t={t.profileForm} r={t.register} errors={t.errors} />
    </div>
  );
}
