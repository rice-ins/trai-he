import Link from "next/link";
import { notFound } from "next/navigation";
import { t as pick } from "@clb/shared/domain/roles";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getProject } from "@/lib/projects";
import { pageMeta } from "@/lib/seo";
import { Container } from "@/components/ui/container";
import { PageHero } from "@/components/layout/page-hero";
import { day, ProjectStatusBadge } from "@/components/projects/project-card";

export async function generateMetadata({ params }: PageProps<"/[locale]/du-an/[code]">) {
  const { locale, code } = await params;
  if (!isLocale(locale)) return {};
  const p = await getProject(code);
  return p ? pageMeta(locale, `/du-an/${code}`, pick(p.name, locale), p.goals.slice(0, 160)) : {};
}

/** Chi tiết dự án công khai (UI06): mục tiêu, nhóm, tiến độ, sản phẩm. Chỉ hiện họ tên thành viên, không có thông tin liên hệ */
export default async function ProjectPage({ params }: PageProps<"/[locale]/du-an/[code]">) {
  const { locale, code } = await params;
  if (!isLocale(locale)) notFound();
  const p = await getProject(code);
  if (!p) notFound();
  const d = getDictionary(locale);
  const t = d.projects;
  const blocks: [string, string][] = [[t.goals, p.goals], [t.content, p.content], [t.outputs, p.outputs], [t.beneficiaries, p.beneficiaries], [t.result, p.result]];
  const card = "rounded-card border border-line bg-white p-6 shadow-soft";

  return (
    <main>
      <PageHero image={p.cover || undefined} title={pick(p.name, locale)} crumbLabel={d.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: d.nav.home }, { href: `/${locale}/du-an`, label: t.title }, { label: p.project_code }]}>
        <div className="mt-5">
          <ProjectStatusBadge status={p.status} locale={locale} />
        </div>
      </PageHero>
      <div className="bg-sand">
        <Container className="grid gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:py-16">
          <div className="space-y-6">
            {blocks.filter(([, v]) => v).map(([k, v]) => (
              <section key={k} className={card}>
                <h2 className="text-xl font-semibold text-coal-900">{k}</h2>
                <p className="mt-3 leading-relaxed whitespace-pre-line text-coal-700">{v}</p>
              </section>
            ))}
          </div>
          <aside className="space-y-6">
            <section className={card}>
              <dl className="space-y-4 text-sm">
                {p.club && (
                  <div>
                    <dt className="text-muted">{t.club}</dt>
                    <dd className="mt-1 font-semibold text-coal-900">
                      <Link href={`/${locale}/cau-lac-bo/${p.club.slug}`} className="hover:underline">
                        {pick(p.club.name, locale)}
                      </Link>
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted">{t.period}</dt>
                  <dd className="mt-1 font-semibold text-coal-900">
                    {day(p.start_date, locale)} – {day(p.end_date, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t.progress}</dt>
                  <dd className="mt-1 font-semibold text-coal-900">{p.progress}%</dd>
                  <div role="progressbar" aria-valuenow={p.progress} aria-valuemin={0} aria-valuemax={100} aria-label={t.progress} className="mt-2 h-2 overflow-hidden rounded-full bg-sand">
                    <div className="h-full rounded-full bg-gold-500" style={{ width: `${p.progress}%` }} />
                  </div>
                </div>
              </dl>
            </section>
            {p.team.length > 0 && (
              <section className={card}>
                <h2 className="font-semibold text-coal-900">{t.team}</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {p.team.map((m) => (
                    <li key={m.name} className="flex items-center justify-between gap-3">
                      <span className="text-coal-800">{m.name}</span>
                      {m.role === "lead" && <span className="text-xs font-semibold text-gold-700">{t.lead_role}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </Container>
      </div>
    </main>
  );
}
