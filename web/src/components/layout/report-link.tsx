"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Link báo cáo ở chân mọi trang, mang theo địa chỉ trang đang xem */
export function ReportLink({ locale, label }: { locale: string; label: string }) {
  const path = usePathname();
  return (
    <Link href={`/${locale}/bao-cao${path.endsWith("/bao-cao") ? "" : `?trang=${encodeURIComponent(path)}`}`} rel="nofollow" className="hover:text-white">
      {label}
    </Link>
  );
}
