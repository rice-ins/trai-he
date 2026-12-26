import { notFound } from "next/navigation";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getAbout, getSponsor } from "@/lib/content/get";
import { pageMeta } from "@/lib/seo";
import { lines, paragraphs } from "@/lib/utils/text";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { PageHero } from "@/components/layout/page-hero";

export async function generateMetadata({ params }: PageProps<"/[locale]/gioi-thieu">) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return pageMeta(locale, "/gioi-thieu", t.about.title, t.about.lead);
}

/** Giới thiệu (UI02, WEB02): sứ mệnh, tầm nhìn, giá trị cốt lõi, cơ cấu tổ chức, đơn vị bảo trợ */
export default async function AboutPage({ params }: PageProps<"/[locale]/gioi-thieu">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [about, sponsor] = await Promise.all([getAbout(), getSponsor()]);
  const mission = pick(about.mission, locale);
  const vision = pick(about.vision, locale);
  const empty = !mission && !vision && about.values.length === 0 && about.structure.length === 0;

  return (
    <main>
      <PageHero title={t.about.title} lead={t.about.lead} crumbLabel={t.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: t.nav.home }, { label: t.about.title }]} />

      {empty && (
        <Section>
          <p className="rounded-card border border-dashed border-line p-8 text-muted">{t.common.updating}</p>
        </Section>
      )}

      {(mission || vision) && (
        <Section>
          <div className="grid gap-6 md:grid-cols-2">
            {[
              { title: t.about.mission, body: mission },
              { title: t.about.vision, body: vision },
            ]
              .filter((b) => b.body)
              .map((b) => (
                <article key={b.title} className="rounded-card border border-line bg-white p-8 shadow-soft">
                  <h2 className="text-2xl font-semibold text-coal-900">{b.title}</h2>
                  <div className="mt-4 space-y-3 leading-relaxed text-coal-700">
                    {paragraphs(b.body).map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </article>
              ))}
          </div>
        </Section>
      )}

      {about.values.length > 0 && (
        <Section tone="sand">
          <SectionHeading title={t.about.values} />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {about.values.map((v, i) => (
              <li key={pick(v.title, locale)} className="rounded-card bg-white p-7 shadow-soft">
                <span className="font-display text-2xl font-semibold text-gold-600">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-xl font-semibold text-coal-900">{pick(v.title, locale)}</h3>
                {pick(v.body, locale) && <p className="mt-2 text-sm leading-relaxed text-muted">{pick(v.body, locale)}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {about.structure.length > 0 && (
        <Section>
          <SectionHeading title={t.about.structure} />
          {/* các cấp từ trên xuống, nối bằng một đường dọc */}
          <ol className="mt-10 max-w-3xl">
            {about.structure.map((s, i) => (
              <li key={pick(s.title, locale)} className="relative pb-8 pl-10 last:pb-0">
                {i < about.structure.length - 1 && <span aria-hidden className="absolute top-7 bottom-0 left-[0.6875rem] w-px bg-line" />}
                <span aria-hidden className="absolute top-1 left-0 grid size-6 place-items-center rounded-full bg-coal-900 text-xs font-semibold text-gold-500">
                  {i + 1}
                </span>
                <h3 className="text-lg font-semibold text-coal-900">{pick(s.title, locale)}</h3>
                {lines(pick(s.body, locale)).length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {lines(pick(s.body, locale)).map((l) => (
                      <li key={l} className="rounded-full bg-sand px-3 py-1 text-sm text-coal-800">
                        {l}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </Section>
      )}

      <Section tone="sand" className="py-16 md:py-20">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-gold-600 uppercase">{t.sponsor.label}</p>
            <p className="mt-2 text-2xl font-semibold text-coal-900">{pick(sponsor.name, locale) || t.sponsor.name}</p>
          </div>
          <Button href={`/${locale}/doi-tac`} variant="dark">
            {t.nav.partners}
          </Button>
        </div>
      </Section>
    </main>
  );
}
