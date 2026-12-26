import { notFound } from "next/navigation";
import { Mail, MapPin, Phone } from "lucide-react";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getClubs } from "@/lib/clubs";
import { getSite } from "@/lib/content/get";
import { pageMeta } from "@/lib/seo";
import { Container } from "@/components/ui/container";
import { PageHero } from "@/components/layout/page-hero";
import { ContactForm } from "@/components/contact/contact-form";

export async function generateMetadata({ params }: PageProps<"/[locale]/lien-he">) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return pageMeta(locale, "/lien-he", t.contact.title, t.contact.lead);
}

/** Liên hệ (WEB11): form + thông tin tổ chức. Đến từ trang CLB (?clb=…) thì điền sẵn chủ đề */
export default async function ContactPage({ params, searchParams }: PageProps<"/[locale]/lien-he">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const slug = (await searchParams).clb;
  const [site, clubs] = await Promise.all([getSite(), typeof slug === "string" ? getClubs() : []]);
  const club = clubs.find((c) => c.slug === slug);
  const address = pick(site.address, locale);
  const info = [
    site.email && { icon: Mail, label: t.contact.email, value: site.email, href: `mailto:${site.email}` },
    site.phone && { icon: Phone, label: t.contact.phone, value: site.phone, href: `tel:${site.phone.replace(/[^+\d]/g, "")}` },
    address && { icon: MapPin, label: t.contact.address, value: address, href: "" },
  ].filter((x) => !!x);

  return (
    <main>
      <PageHero title={t.contact.title} lead={t.contact.lead} crumbLabel={t.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: t.nav.home }, { label: t.contact.title }]} />
      <div className="bg-sand">
        <Container className="grid gap-10 py-16 lg:grid-cols-[minmax(0,1fr)_20rem] lg:py-20">
          <ContactForm t={t.contact} subject={club ? `${t.clubs.joinCta}: ${pick(club.name, locale)}` : ""} />
          {info.length > 0 && (
            <aside>
              <h2 className="text-lg font-semibold text-coal-900">{t.contact.infoTitle}</h2>
              <dl className="mt-5 space-y-5">
                {info.map(({ icon: Icon, label, value, href }) => (
                  <div key={label} className="flex gap-3">
                    <Icon className="mt-0.5 size-5 shrink-0 text-gold-600" aria-hidden />
                    <div>
                      <dt className="text-sm text-muted">{label}</dt>
                      <dd className="font-medium text-coal-900">{href ? <a href={href} className="hover:underline">{value}</a> : value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </aside>
          )}
        </Container>
      </div>
    </main>
  );
}
