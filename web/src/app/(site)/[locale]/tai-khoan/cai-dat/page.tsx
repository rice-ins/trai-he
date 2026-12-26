import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getMe } from "@/lib/account/session";
import { PasswordForm } from "@/components/account/password-form";

/** Cài đặt tài khoản: đổi mật khẩu */
export default async function SettingsPage({ params }: PageProps<"/[locale]/tai-khoan/cai-dat">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).account;
  const me = await getMe(locale);
  if (!me) return null;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-coal-900">{t.area.settings}</h1>
      <section className="rounded-card border border-line bg-white p-6 shadow-soft sm:p-8">
        <h2 className="text-xl font-semibold text-coal-900">{t.settingsForm.changePassword}</h2>
        <p className="mt-1 mb-6 text-sm text-muted">{me.email}</p>
        <PasswordForm t={t.settingsForm} errors={t.errors} />
      </section>
    </div>
  );
}
