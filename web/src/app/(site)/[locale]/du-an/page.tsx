import Link from "next/link";
import { notFound } from "next/navigation";
import { PROJECT_LABELS } from "@clb/shared/domain/project";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getProjects } from "@/lib/projects";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils/cn";
import { Section } from "@/components/ui/section";
import { PageHero } from "@/components/layout/page-hero";
import { ProjectCard } from "@/components/projects/project-card";

export async function generateMetadata({ params }: PageProps<"/[locale]/du-an">) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return pageMeta(locale, "/du-an", t.projects.title, t.projects.lead);
}

const GROUPS = ["running", "completed"] as const;

/** Danh sách dự án công khai (UI05): lọc theo trạng thái bằng ?trang-thai= */
export default async function ProjectsPage({ params, searchParams }: PageProps<"/[locale]/du-an">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const status = (await searchParams)["trang-thai"];
  const all = await getProjects();
  const active = GROUPS.find((g) => g === status) ?? "";
  // "đang triển khai" gồm cả dự án vừa được duyệt và đang chờ nghiệm thu
  const shown = !active ? all : all.filter((p) => (active === "completed" ? p.status === "completed" : p.status !== "completed"));
  const base = `/${locale}/du-an`;
  const pill = (on: boolean) => cn("inline-flex shrink-0 items-center rounded-full border px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors", on ? "border-gold-500 bg-gold-500 text-coal-950" : "border-line bg-white text-coal-800 hover:border-coal-300");

  return (
    <main>
      <PageHero title={t.projects.title} lead={t.projects.lead} crumbLabel={t.nav.breadcrumb} crumbs={[{ href: `/${locale}`, label: t.nav.home }, { label: t.projects.title }]} />
      <Section tone="sand">
        {all.length === 0 ? (
          <p className="rounded-card border border-dashed border-line bg-white p-8 text-muted">{t.projects.empty}</p>
        ) : (
          <>
            <nav aria-label={t.projects.title} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
              <Link href={base} aria-current={!active ? "page" : undefined} className={pill(!active)}>
                {t.common.all}
              </Link>
              {GROUPS.map((g) => (
                <Link key={g} href={`${base}?trang-thai=${g}`} aria-current={active === g ? "page" : undefined} className={pill(active === g)}>
                  {PROJECT_LABELS[g][locale]}
                </Link>
              ))}
            </nav>
            {shown.length === 0 ? (
              <p className="mt-8 rounded-card border border-dashed border-line bg-white p-8 text-muted">{t.projects.noMatch}</p>
            ) : (
              <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {shown.map((p) => (
                  <ProjectCard key={p.project_code} item={p} locale={locale} />
                ))}
              </ul>
            )}
          </>
        )}
      </Section>
    </main>
  );
}
