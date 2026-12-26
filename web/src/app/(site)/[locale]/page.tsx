import { notFound } from "next/navigation";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getClubs } from "@/lib/clubs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";

/** Trang chủ (bản khung của Đợt 0): thông điệp, 6 CLB lấy từ API, đơn vị bảo trợ. Đợt 1 bổ sung đủ các khối của SRS 4.3 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const clubs = await getClubs();

  return (
    <main>
      <section className="bg-coal-900 text-white">
        <Container className="py-20 md:py-28">
          <p className="text-sm font-semibold tracking-[0.18em] text-gold-400 uppercase">{t.brand.club}</p>
          <h1 className="mt-5 max-w-3xl text-4xl leading-[1.1] font-semibold sm:text-5xl md:text-6xl">
            {t.brand.tagline.map((line, i) => (
              <span key={line} className={i === t.brand.tagline.length - 1 ? "block text-gold-500" : "block"}>
                {line}
              </span>
            ))}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-coal-100">{t.home.intro}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button href="#clubs" size="lg">
              {t.home.joinNow}
            </Button>
            <Button href="#clubs" size="lg" variant="ghostLight">
              {t.home.exploreClubs}
            </Button>
          </div>
        </Container>
      </section>

      <Section id="clubs" tone="sand">
        <SectionHeading title={t.home.clubsTitle} description={t.home.clubsLead} />
        {clubs.length === 0 ? (
          <p className="mt-10 rounded-card border border-dashed border-line bg-white p-8 text-muted">{t.home.noClubs}</p>
        ) : (
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {clubs.map((c) => (
              <li key={c.id} className="flex flex-col rounded-card border border-line bg-white p-6 shadow-soft">
                <span className="text-xs font-semibold tracking-wider text-gold-600">{c.club_code}</span>
                <h3 className="mt-2 text-xl font-semibold text-coal-900">{pick(c.name, locale)}</h3>
                {pick(c.summary, locale) && <p className="mt-2 text-sm leading-relaxed text-muted">{pick(c.summary, locale)}</p>}
                <div className="mt-auto pt-5">
                  {c.status === "paused" ? <Badge tone="navy">{t.home.paused}</Badge> : c.recruiting && <Badge tone="gold">{t.home.recruiting}</Badge>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <section id="sponsor" className="border-t border-line bg-white py-14">
        <Container className="flex flex-col gap-2 md:flex-row md:items-baseline md:gap-6">
          <p className="shrink-0 text-xs font-semibold tracking-[0.18em] text-gold-600 uppercase">{t.sponsor.label}</p>
          <p className="text-lg font-semibold text-coal-900">{t.sponsor.name}</p>
        </Container>
      </section>
    </main>
  );
}
