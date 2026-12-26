"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";

/** Menu khu thành viên: dải ngang cuộn được trên điện thoại, cột bên trái trên máy tính */
export function AccountNav({ items, label, signOut }: { items: { href: string; label: string; badge?: number }[]; label: string; signOut: React.ReactNode }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
      {items.map((i, n) => {
        const active = n === 0 ? path === i.href : (path === i.href || path.startsWith(`${i.href}/`));
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={cn("flex shrink-0 items-center justify-between gap-2 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap lg:rounded-xl lg:py-2.5", active ? "bg-coal-900 text-white" : "text-coal-700 hover:bg-white")}
          >
            {i.label}
            {!!i.badge && <span className={cn("rounded-full px-2 text-xs font-semibold", active ? "bg-gold-500 text-coal-950" : "bg-gold-100 text-gold-700")}>{i.badge}</span>}
          </Link>
        );
      })}
      <div className="shrink-0 lg:mt-4 lg:border-t lg:border-line lg:pt-4">{signOut}</div>
    </nav>
  );
}
