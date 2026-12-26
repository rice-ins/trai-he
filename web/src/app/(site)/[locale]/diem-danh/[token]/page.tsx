import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { mineOrNull } from "@/lib/events";
import type { Me } from "@/lib/account/types";
import { AuthCard, primaryButton } from "@/components/account/form-bits";
import { CheckinBox } from "@/components/events/checkin-box";

export const metadata = { robots: { index: false } };

/** Trang mở ra khi quét mã QR điểm danh. Chưa đăng nhập → đăng nhập rồi quay lại đúng trang này */
export default async function CheckinPage({ params }: PageProps<"/[locale]/diem-danh/[token]">) {
  const { locale, token } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).checkin;
  const me = await mineOrNull<Me>("/api/me");
  if (!me)
    return (
      <AuthCard title={t.title} lead={t.loginLead}>
        <Link href={`/${locale}/dang-nhap?next=${encodeURIComponent(`/${locale}/diem-danh/${token}`)}`} className={`${primaryButton} w-full`}>
          {t.login}
        </Link>
      </AuthCard>
    );
  return (
    <AuthCard title={t.title}>
      <CheckinBox token={token} account={`${me.profile.full_name} (${me.profile.member_code})`} locale={locale} t={t} />
    </AuthCard>
  );
}
