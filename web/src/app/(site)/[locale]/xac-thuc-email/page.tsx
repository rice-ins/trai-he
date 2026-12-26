import { notFound, redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { AuthCard } from "@/components/account/form-bits";
import { VerifyForm } from "@/components/account/verify-form";

export const metadata = { robots: { index: false } };

/** Bước 2 của đăng ký: nhập mã gửi qua email */
export default async function VerifyPage({ params, searchParams }: PageProps<"/[locale]/xac-thuc-email">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const email = (await searchParams).email;
  if (typeof email !== "string" || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect(`/${locale}/dang-ky`);
  const t = getDictionary(locale);
  return (
    <AuthCard
      title={t.account.verify.title}
      lead={
        <>
          {t.account.verify.lead} <strong className="font-semibold break-all text-coal-900">{email}</strong>
        </>
      }
    >
      <VerifyForm locale={locale} email={email} t={t.account.verify} errors={t.account.errors} />
    </AuthCard>
  );
}
