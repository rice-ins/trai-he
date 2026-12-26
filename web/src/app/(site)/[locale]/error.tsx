"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { Container } from "@/components/ui/container";
import { primaryButton } from "@/components/account/form-bits";

/** Lỗi bất ngờ (vd API đang khởi động lại): báo rõ và cho thử lại, không hiện chi tiết kỹ thuật */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { locale } = useParams<{ locale: string }>();
  const t = getDictionary(isLocale(locale) ? locale : "vi").errorPage;
  useEffect(() => console.error(error), [error]);
  return (
    <main>
      <Container className="py-28 text-center">
        <h1 className="text-3xl font-semibold text-coal-900">{t.title}</h1>
        <p className="mt-3 text-muted">{t.body}</p>
        <button type="button" onClick={reset} className={`${primaryButton} mt-8`}>
          {t.retry}
        </button>
      </Container>
    </main>
  );
}
