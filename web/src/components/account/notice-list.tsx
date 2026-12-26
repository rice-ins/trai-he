import Link from "next/link";
import { t as pick } from "@clb/shared/domain/roles";
import type { Locale } from "@/i18n/config";
import type { Notice } from "@/lib/account/types";
import { cn } from "@/lib/utils/cn";

/** Danh sách thông báo: thông báo chưa đọc có chấm vàng và nền trắng đậm hơn */
export function NoticeList({ items, locale }: { items: Notice[]; locale: Locale }) {
  const fmt = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-white shadow-soft">
      {items.map((n) => {
        const href = !n.link ? "" : n.link.startsWith("/admin") ? n.link : `/${locale}${n.link}`;
        return (
          <li key={n.id} className={cn("relative flex gap-3 p-5", !n.read_at && "bg-gold-100/70")}>
            <span aria-hidden className={cn("mt-2 size-2 shrink-0 rounded-full", n.read_at ? "bg-transparent" : "bg-gold-500")} />
            <div className="min-w-0">
              <p className="font-semibold text-coal-900">{href ? <Link href={href} className="after:absolute after:inset-0">{pick(n.title, locale)}</Link> : pick(n.title, locale)}</p>
              <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-coal-700">{pick(n.body, locale)}</p>
              <time dateTime={n.created_at} className="mt-2 block text-xs text-muted">
                {fmt.format(new Date(n.created_at))}
              </time>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
