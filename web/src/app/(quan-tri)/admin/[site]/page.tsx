import Link from "next/link";
import { ArrowRight, Inbox } from "lucide-react";
import { requireSite } from "@/quan-tri/lib/data/session";
import { findSection } from "@clb/shared/blueprints";
import { api } from "@/quan-tri/lib/api";

/** Tổng quan site: liên hệ mới + lối vào từng mục nội dung theo nhóm của blueprint */
export default async function SiteHome({ params }: PageProps<"/admin/[site]">) {
  const { site: slug } = await params;
  const { site, blueprint } = await requireSite(slug);
  const stats = await api<{ counts: Record<string, number>; fresh: number }>(`/api/sites/${site.slug}/stats`);
  const counts = new Map(Object.entries(stats.counts));
  const base = `/admin/${site.slug}`;

  return (
    <main className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Tổng quan</h1>
        <p className="mt-1 text-sm text-coal-500">Chọn một mục để sửa. Bấm Lưu là trang web cập nhật ngay, không cần làm gì thêm.</p>
      </div>

      <Link href={`${base}/dang-ky`} className="flex items-center gap-4 rounded-xl border border-brand-500 bg-brand-50 p-5 hover:bg-brand-100">
        <Inbox className="size-8 shrink-0 text-brand-600" aria-hidden />
        <span className="flex-1">
          <span className="text-3xl font-semibold">{stats.fresh ?? 0}</span>
          <span className="ml-2 text-sm text-coal-700">lượt liên hệ mới chưa xử lý</span>
        </span>
        <ArrowRight className="size-5 text-coal-500" aria-hidden />
      </Link>

      {blueprint.nav.map((g) => (
        <section key={g.label} className="space-y-3">
          <h2 className="text-xs font-semibold tracking-wide text-coal-500 uppercase">{g.label}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {g.items.map((k) => {
              const s = findSection(blueprint, k);
              if (!s) return null;
              return (
                <li key={k}>
                  <Link href={`${base}/${k}`} className="flex h-full items-center justify-between gap-3 rounded-xl border border-line bg-white p-4 hover:border-coal-300">
                    <span className="font-medium">{s.def.label}</span>
                    <span className="text-sm text-coal-500">{s.type === "collection" ? `${counts.get(k) ?? 0} mục` : "Sửa"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
