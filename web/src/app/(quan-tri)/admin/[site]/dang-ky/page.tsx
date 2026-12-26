import Link from "next/link";
import { Download } from "lucide-react";
import { requireSite } from "@/quan-tri/lib/data/session";
import { api } from "@/quan-tri/lib/api";
import type { Submission } from "@/quan-tri/lib/data/types";
import { cn } from "@/quan-tri/lib/cn";
import { StatusSelect } from "@/quan-tri/components/admin/status-select";
import { statusLabels } from "@/quan-tri/lib/data/status-labels";

export const metadata = { title: "Liên hệ nhận được" };

/** Danh sách form gửi từ trang web, lọc theo loại form + trạng thái */
export default async function SubmissionsPage({ params, searchParams }: PageProps<"/admin/[site]/dang-ky">) {
  const { site: slug } = await params;
  const sp = await searchParams;
  const form = typeof sp.form === "string" ? sp.form : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const { site, blueprint } = await requireSite(slug);
  const rows = await api<Submission[]>(`/api/sites/${site.slug}/submissions`, { query: { form, status, limit: 500 } });

  const base = `/admin/${site.slug}/dang-ky`;
  const link = (k: string, v: string) => {
    const p = new URLSearchParams({ ...(form && { form }), ...(status && { status }), [k]: v });
    if (!v) p.delete(k);
    return `${base}?${p}`;
  };
  const fmt = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
  const chip = (active: boolean) => cn("rounded-full border px-3 py-1 text-xs font-medium", active ? "border-brand-500 bg-brand-500" : "border-line hover:border-coal-300");

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Liên hệ nhận được</h1>
        <a href={`${base}/csv?${new URLSearchParams({ form, status })}`} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line px-4 text-sm font-semibold hover:border-coal-300">
          <Download className="size-4" /> Xuất CSV
        </a>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={link("form", "")} className={chip(!form)}>Mọi form</Link>
        {Object.entries(blueprint.forms).map(([k, f]) => <Link key={k} href={link("form", k)} className={chip(form === k)}>{f.label}</Link>)}
        <span className="mx-1 w-px bg-line" />
        <Link href={link("status", "")} className={chip(!status)}>Mọi trạng thái</Link>
        {Object.entries(statusLabels).map(([k, l]) => <Link key={k} href={link("status", k)} className={chip(status === k)}>{l}</Link>)}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-10 text-center text-coal-500">Chưa có lượt liên hệ nào.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {rows.map((r) => {
            const fields = blueprint.forms[r.form_type]?.fields ?? {};
            return (
              <li key={r.id} className="grid gap-3 p-4 sm:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <p className="text-xs text-coal-500">
                    {fmt.format(new Date(r.created_at))} · {blueprint.forms[r.form_type]?.label ?? r.form_type}
                  </p>
                  <dl className="mt-1.5 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                    {Object.entries(r.data).filter(([, v]) => v !== "" && v !== false && v != null).map(([k, v]) => (
                      <div key={k} className="flex gap-2">
                        <dt className="shrink-0 text-coal-500">{fields[k]?.label ?? k}:</dt>
                        <dd className="min-w-0 break-words">{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusSelect site={site.slug} id={r.id} status={r.status} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
