import { notFound } from "next/navigation";
import { t as pick, type I18nText } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { api } from "@/quan-tri/lib/api";
import { getMe } from "@/lib/account/session";
import { MembershipList } from "@/components/account/membership-list";

/** Câu lạc bộ của tôi: trạng thái từng yêu cầu, lời nhắn của ban chủ nhiệm, gửi lại / rời / xin tham gia thêm */
export default async function MyClubsPage({ params }: PageProps<"/[locale]/tai-khoan/cau-lac-bo">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).account;
  const me = await getMe(locale);
  if (!me) return null;
  const open = await api<{ id: string; name: I18nText; summary: I18nText }[]>("/api/me/clubs-open");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-coal-900">{t.area.clubs}</h1>
      {me.memberships.length === 0 && <p className="rounded-card border border-dashed border-line bg-white p-6 text-muted">{t.area.noClubs}</p>}
      <MembershipList items={me.memberships} open={open.map((c) => ({ id: c.id, name: pick(c.name, locale), summary: pick(c.summary, locale) }))} locale={locale} t={t.myClubs} errors={t.errors} />
    </div>
  );
}
