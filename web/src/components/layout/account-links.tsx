"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Nút cuối thanh đầu trang: chưa đăng nhập → Đăng nhập + Đăng ký; đang đăng nhập → Tài khoản.
 * Đọc cookie đánh dấu luyt_in (không chứa phiên) ở trình duyệt, nhờ vậy trang công khai vẫn được dựng sẵn.
 */
export function AccountLinks({ locale, labels }: { locale: string; labels: { login: string; register: string; account: string } }) {
  const path = usePathname();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => setSignedIn(/(?:^|; )luyt_in=1/.test(document.cookie)), [path]);

  const primary = "inline-flex h-10 shrink-0 items-center rounded-full bg-gold-500 px-5 text-sm font-semibold whitespace-nowrap text-coal-950 hover:bg-gold-400";
  if (signedIn) {
    return (
      <Link href={`/${locale}/tai-khoan`} className={primary}>
        {labels.account}
      </Link>
    );
  }
  return (
    <>
      <Link href={`/${locale}/dang-nhap`} className="inline-flex h-10 shrink-0 items-center rounded-full px-3 text-sm font-semibold whitespace-nowrap text-coal-900 hover:bg-sand">
        {labels.login}
      </Link>
      <Link href={`/${locale}/dang-ky`} className={primary}>
        {labels.register}
      </Link>
    </>
  );
}
