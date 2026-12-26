import { notFound } from "next/navigation";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getPolicy } from "@/lib/content/get";
import { pageMeta } from "@/lib/seo";
import { formatDay, markdownToHtml } from "@/lib/utils/text";
import { Container } from "@/components/ui/container";
import { PageHero } from "@/components/layout/page-hero";

export async function generateMetadata({ params }: PageProps<"/[locale]/chinh-sach">) {
  const { locale } = await params;
  return isLocale(locale) ? pageMeta(locale, "/chinh-sach", getDictionary(locale).policy.title) : {};
}

/** Chính sách quyền riêng tư (NFR13) — nội dung sửa trong trang quản trị */
export default async function PolicyPage({ params }: PageProps<"/[locale]/chinh-sach">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = getDictionary(locale);
  const p = await getPolicy();
  const body = pick(p.body, locale);
  return (
    <main>
      <PageHero title={d.policy.title} lead={p.updated ? `${d.policy.updated}: ${formatDay(p.updated, locale)}` : undefined} crumbLabel={d.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: d.nav.home }, { label: d.policy.title }]} />
      <Container className="max-w-3xl py-14">{body ? <div className="prose-article" dangerouslySetInnerHTML={{ __html: markdownToHtml(body) }} /> : <p className="text-muted">{d.common.updating}</p>}</Container>
    </main>
  );
}
