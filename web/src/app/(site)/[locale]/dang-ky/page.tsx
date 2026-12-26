import { notFound } from "next/navigation";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getClubs } from "@/lib/clubs";
import { pageMeta } from "@/lib/seo";
import { Container } from "@/components/ui/container";
import { PageHero } from "@/components/layout/page-hero";
import { RegisterForm } from "@/components/account/register-form";

export async function generateMetadata({ params }: PageProps<"/[locale]/dang-ky">) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return pageMeta(locale, "/dang-ky", t.account.register.title, t.account.register.lead);
}

/** Đăng ký thành viên (UI10, WEB12). Đến từ trang CLB (?clb=…) thì chọn sẵn CLB đó */
export default async function RegisterPage({ params, searchParams }: PageProps<"/[locale]/dang-ky">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const slug = (await searchParams).clb;
  const clubs = (await getClubs()).filter((c) => c.status === "active" && c.recruiting);
  return (
    <main>
      <PageHero title={t.account.register.title} lead={t.account.register.lead} crumbLabel={t.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: t.nav.home }, { label: t.account.register.title }]} />
      <div className="bg-sand">
        <Container className="max-w-3xl py-12 md:py-16">
          <RegisterForm
            policyLabel={getDictionary(locale).policy.title}
            locale={locale}
            t={t.account.register}
            errors={t.account.errors}
            loginLabel={t.nav.login}
            clubs={clubs.map((c) => ({ id: c.id, name: pick(c.name, locale), summary: pick(c.summary, locale) }))}
            preselected={clubs.filter((c) => c.slug === slug).map((c) => c.id)}
          />
        </Container>
      </div>
    </main>
  );
}
