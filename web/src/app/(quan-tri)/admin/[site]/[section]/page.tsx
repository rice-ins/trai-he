import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { requireSite } from "@/quan-tri/lib/data/session";
import { findSection } from "@clb/shared/blueprints";
import { emptyObject } from "@clb/shared/blueprints/to-zod";
import { plainText } from "@clb/shared/blueprints/builders";
import { getEntry, listEntries } from "@/quan-tri/lib/data/entries";
import { buildFormCtx } from "@/quan-tri/lib/data/form-context";
import { EntryForm } from "@/quan-tri/components/admin/entry-form";
import { CollectionTable } from "@/quan-tri/components/admin/collection-table";

/** 1 mục menu: singleton → form sửa luôn; collection → bảng danh sách */
export default async function SectionPage({ params }: PageProps<"/admin/[site]/[section]">) {
  const { site: slug, section: key } = await params;
  const { site, blueprint } = await requireSite(slug);
  const section = findSection(blueprint, key);
  if (!section) notFound();

  if (section.type === "singleton") {
    const entry = await getEntry(site.slug, key, "_");
    const saved = entry?.data ?? {};
    const ctx = await buildFormCtx(site, blueprint, section.def.fields);
    return (
      <main className="space-y-6">
        <h1 className="text-2xl font-semibold">{section.def.label}</h1>
        <EntryForm ctx={ctx} section={key} fields={section.def.fields} initial={{ ...emptyObject(section.def.fields), ...saved }} />
      </main>
    );
  }

  const def = section.def;
  const entries = await listEntries(site.slug, key);
  const fmt = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const rows = entries.map((e) => ({
    slug: e.slug,
    title: plainText(e.data[def.titleField]),
    extra: (def.columns ?? []).map((c) => plainText(e.data[c])),
    published: e.published,
    updated: fmt.format(new Date(e.updated_at)),
  }));

  return (
    <main className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{def.label} <span className="text-base font-normal text-coal-500">({entries.length})</span></h1>
        <Link href={`/admin/${site.slug}/${key}/moi`} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">
          <Plus className="size-4" /> Thêm mới
        </Link>
      </div>
      <CollectionTable site={site.slug} collection={key} rows={rows} columns={(def.columns ?? []).map((c) => (def.fields[c]?.label ?? c))} />
    </main>
  );
}
