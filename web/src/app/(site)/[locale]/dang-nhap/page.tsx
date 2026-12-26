import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { AuthCard } from "@/components/account/form-bits";
import { MemberLoginForm } from "@/components/account/login-form";

export const metadata = { robots: { index: false } };

/** Đăng nhập (UI11). Sau khi đăng nhập quay lại trang đang định vào (chỉ nhận đường dẫn trong khu thành viên) */
export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/dang-nhap">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const next = (await searchParams).next;
  const home = `/${locale}/tai-khoan`;
  return (
    <AuthCard title={t.account.login.title} lead={t.account.login.lead}>
      <MemberLoginForm locale={locale} next={typeof next === "string" && next.startsWith(`/${locale}/`) ? next : home} t={t.account.login} errors={t.account.errors} registerLabel={t.nav.register} />
    </AuthCard>
  );
}
