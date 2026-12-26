import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { api } from "@/quan-tri/lib/api";
import { getMe } from "@/lib/account/session";
import type { Notice } from "@/lib/account/types";
import { markAllRead } from "../../account-actions";
import { NoticeList } from "@/components/account/notice-list";

/** Thông báo trong hệ thống (SRS 3.9) */
export default async function NotificationsPage({ params }: PageProps<"/[locale]/tai-khoan/thong-bao">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).account.area;
  const me = await getMe(locale);
  if (!me) return null;
  const items = await api<Notice[]>("/api/me/notifications", { query: { limit: 100 } });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-coal-900">{t.notifications}</h1>
        {me.unread > 0 && (
          <form action={markAllRead}>
            <button className="inline-flex h-10 items-center rounded-full border border-coal-900/15 bg-white px-4 text-sm font-semibold text-coal-900 hover:border-coal-900/40">{t.markAllRead}</button>
          </form>
        )}
      </div>
      {items.length === 0 ? <p className="rounded-card border border-dashed border-line bg-white p-6 text-muted">{t.noNotifications}</p> : <NoticeList items={items} locale={locale} />}
    </div>
  );
}
