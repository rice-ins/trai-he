import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getAdvisors } from "@/lib/clubs";
import { getPartners, getSponsor } from "@/lib/content/get";
import { pageMeta } from "@/lib/seo";
import { paragraphs } from "@/lib/utils/text";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { PageHero } from "@/components/layout/page-hero";

export async function generateMetadata({ params }: PageProps<"/[locale]/doi-tac">) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return pageMeta(locale, "/doi-tac", t.partners.title, t.partners.lead);
}

/**
 * Đối tác & Bảo trợ (WEB03, WEB10): giới thiệu RIVA với nhãn "Đơn vị bảo trợ" rõ ràng và phạm vi vai trò bảo trợ
 * (không thể hiện RIVA trực tiếp tổ chức mọi hoạt động — SRS phụ lục), rồi danh sách đối tác.
 */
export default async function PartnersPage({ params }: PageProps<"/[locale]/doi-tac">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [sponsor, partners, advisors] = await Promise.all([getSponsor(), getPartners(), getAdvisors()]);
  const intro = pick(sponsor.intro, locale);
  const role = pick(sponsor.role, locale);

  return (
    <main>
      <PageHero title={t.partners.title} lead={t.partners.lead} crumbLabel={t.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: t.nav.home }, { label: t.partners.title }]} />

      <Section id="bao-tro">
        <div className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-gold-600 uppercase">{t.sponsor.label}</p>
            {sponsor.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={sponsor.logo} alt="" className="mt-5 h-24 w-auto" />
            )}
          </div>
          <div>
            <h2 className="text-3xl leading-tight font-semibold text-coal-900 md:text-4xl">{pick(sponsor.name, locale) || t.sponsor.name}</h2>
            {intro && (
              <div className="mt-5 space-y-4 text-lg leading-relaxed text-coal-700">
                {paragraphs(intro).map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            )}
            {role && (
              <div className="mt-8 rounded-card bg-sand p-6">
                <h3 className="text-lg font-semibold text-coal-900">{t.partners.sponsorRole}</h3>
                <div className="mt-2 space-y-3 leading-relaxed text-coal-700">
                  {paragraphs(role).map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </div>
            )}
            {sponsor.website && (
              <Button href={sponsor.website} external variant="outline" className="mt-8">
                {t.partners.visitSponsor} <ExternalLink className="size-4" aria-hidden />
              </Button>
            )}
          </div>
        </div>
      </Section>

      {advisors.length > 0 && (
        <Section className="pt-0 md:pt-0">
          <SectionHeading title={t.partners.advisors} />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {advisors.map((a) => (
              <li key={a.id} className="rounded-card border border-line bg-white p-6 shadow-soft">
                <div className="flex items-center gap-4">
                  {a.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.photo} alt="" loading="lazy" className="size-16 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden className="grid size-16 place-items-center rounded-full bg-gold-100 text-xl font-semibold text-gold-700">
                      {a.name.trim().split(/\s+/).pop()?.charAt(0)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-semibold text-coal-900">{a.name}</h3>
                    <p className="text-sm text-muted">{pick(a.position, locale)}</p>
                  </div>
                </div>
                {pick(a.field, locale) && <p className="mt-4 text-sm font-medium text-coal-800">{pick(a.field, locale)}</p>}
                {pick(a.bio, locale) && <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted">{pick(a.bio, locale)}</p>}
                {a.clubs.length > 0 && <p className="mt-3 text-xs text-muted">{a.clubs.map((c) => pick(c, locale)).join(" · ")}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section tone="sand">
        <SectionHeading title={t.partners.listTitle} />
        {partners.length === 0 ? (
          <p className="mt-10 rounded-card border border-dashed border-line bg-white p-8 text-muted">{t.partners.empty}</p>
        ) : (
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((p) => (
              <li key={p.slug} className="flex flex-col rounded-card border border-line bg-white p-6 shadow-soft">
                <div className="flex items-center gap-4">
                  {p.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.logo} alt="" loading="lazy" className="size-14 rounded-xl object-contain" />
                  ) : (
                    <span aria-hidden className="grid size-14 place-items-center rounded-xl bg-sand font-semibold text-coal-700">
                      {pick(p.name, locale).trim().charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-semibold text-coal-900">{pick(p.name, locale)}</h3>
                    <p className="text-xs text-muted">{t.partners.kinds[p.kind] ?? p.kind}</p>
                  </div>
                </div>
                {pick(p.description, locale) && <p className="mt-4 text-sm leading-relaxed text-muted">{pick(p.description, locale)}</p>}
                {p.website && (
                  <a href={p.website} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-coal-900 hover:underline">
                    {t.common.website} <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section tone="brand" className="py-16 md:py-20">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <SectionHeading brand title={t.partners.becomeTitle} />
          <Button href={`/${locale}/lien-he`} variant="dark" size="lg" className="self-start md:self-auto">
            {t.partners.becomeCta}
          </Button>
        </div>
      </Section>
    </main>
  );
}
