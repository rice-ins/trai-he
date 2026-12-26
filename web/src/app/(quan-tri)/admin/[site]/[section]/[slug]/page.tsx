import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireSite } from "@/quan-tri/lib/data/session";
import { findSection } from "@clb/shared/blueprints";
import { emptyObject } from "@clb/shared/blueprints/to-zod";
import { getEntry } from "@/quan-tri/lib/data/entries";
import { buildFormCtx } from "@/quan-tri/lib/data/form-context";
import { EntryForm } from "@/quan-tri/components/admin/entry-form";

/** Sửa 1 mục của collection ("moi" = tạo mục mới) */
export default async function EntryPage({ params }: PageProps<"/admin/[site]/[section]/[slug]">) {
  const { site: siteSlug, section: key, slug } = await params;
  const { site, blueprint } = await requireSite(siteSlug);
  const section = findSection(blueprint, key);
  if (!section || section.type !== "collection") notFound();

  const isNew = slug === "moi";
  const entry = isNew ? null : await getEntry(site.slug, key, slug);
  if (!isNew && !entry) notFound();
  const ctx = await buildFormCtx(site, blueprint, section.def.fields);
  const title = isNew ? "Thêm mới" : String(entry!.data[section.def.titleField] ?? slug);

  return (
    <main className="space-y-6">
      <div>
        <Link href={`/admin/${site.slug}/${key}`} className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> {section.def.label}
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">{title}</h1>
      </div>
      <EntryForm
        ctx={ctx}
        section={key}
        fields={section.def.fields}
        initial={{ ...emptyObject(section.def.fields), ...(entry?.data ?? {}) }}
        slug={isNew ? "" : slug}
        published={entry?.published ?? true}
      />
    </main>
  );
}
