import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { AuthCard } from "@/components/account/form-bits";
import { SetPasswordForm } from "@/components/account/set-password-form";

export const metadata = { robots: { index: false }, referrer: "no-referrer" as const };

/** Đích của link "quên mật khẩu" gửi cho thành viên, theo ngôn ngữ của họ */
export default async function SetPasswordPage({ params, searchParams }: PageProps<"/[locale]/dat-mat-khau">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { token } = await searchParams;
  const t = getDictionary(locale).setPassword;
  return (
    <AuthCard title={t.title}>
      <SetPasswordForm token={typeof token === "string" ? token : ""} locale={locale} t={t} />
    </AuthCard>
  );
}
