"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALE_COOKIE, LOCALES, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

/** Chuyển Việt ↔ Anh, giữ nguyên trang đang xem; nhớ lựa chọn để lần sau vào đúng ngôn ngữ */
export function LanguageSwitch({ locale, label, dark }: { locale: Locale; label: string; dark?: boolean }) {
  const path = usePathname();
  const rest = path.split("/").slice(2).join("/");
  return (
    <nav aria-label={label} className={cn("flex items-center rounded-full border p-0.5 text-xs font-semibold", dark ? "border-white/25" : "border-line")}>
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest ? `/${rest}` : ""}`}
          hrefLang={l}
          aria-current={l === locale ? "true" : undefined}
          onClick={() => {
            document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
          }}
          className={cn(
            "rounded-full px-2.5 py-1 uppercase transition-colors",
            l === locale ? "bg-coal-900 text-white" : dark ? "text-white/80 hover:text-white" : "text-coal-500 hover:text-coal-900",
          )}
        >
          {l}
        </Link>
      ))}
    </nav>
  );
}
