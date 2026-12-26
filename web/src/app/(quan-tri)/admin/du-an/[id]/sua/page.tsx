import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { apiMaybe, apiPage } from "@/quan-tri/lib/api";
import type { Person, ProjectDetail, ProjectOptions } from "@/quan-tri/lib/data/projects";
import { ProjectForm } from "@/quan-tri/components/admin/project-form";

export const metadata = { title: "Sửa dự án" };

/** Sửa nội dung đề xuất. API quyết định ai sửa được và lúc nào */
export default async function ProjectEditPage({ params }: PageProps<"/admin/du-an/[id]/sua">) {
  const { id } = await params;
  const p = await apiPage<ProjectDetail>(`/api/projects/${encodeURIComponent(id)}`);
  if (!p.can.edit) notFound();
  const [options, people] = await Promise.all([
    apiMaybe<ProjectOptions>("/api/projects/options"),
    apiPage<(Person & { advisor?: boolean })[]>(`/api/projects/${encodeURIComponent(id)}/candidates`),
  ]);
  return (
    <main className="space-y-6">
      <div>
        <Link href={`/admin/du-an/${p.id}`} className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> {p.project_code}
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">Sửa: {p.name.vi}</h1>
      </div>
      <ProjectForm project={p} club={p.club.id} kind={p.kind} options={{ clubs: [p.club], all_clubs: options?.all_clubs ?? p.partner_clubs, people: people.map((x) => ({ ...x, advisor: !!x.advisor })) }} />
    </main>
  );
}
