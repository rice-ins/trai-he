import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { PROJECT_KIND_LABELS, PROJECT_KINDS, PROJECT_LABELS, PROJECT_STATUSES, RIVA_LABELS } from "@clb/shared/domain/project";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { fmtDay, projectTone, type ProjectList } from "@/quan-tri/lib/data/projects";

export const metadata = { title: "Dự án & kế hoạch" };

/** Danh sách dự án và kế hoạch hoạt động (UI18). API chỉ trả phần người gọi được xem: CLB mình, dự án mình tham gia, dự án gửi RIVA */
export default async function ProjectsPage({ searchParams }: PageProps<"/admin/du-an">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const f = { q: one("q"), club: one("clb"), status: one("trang-thai"), kind: one("loai"), riva: one("riva"), overdue: one("qua-han") };
  const data = await apiPage<ProjectList>("/api/projects", { query: f });
  const filtered = Object.values(f).some(Boolean);
  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {f.riva === "pending" ? "Chờ RIVA xem xét" : "Dự án & kế hoạch"} <span className="text-base font-normal text-coal-500">({data.items.length})</span>
          </h1>
          <p className="mt-1 text-sm text-coal-500">Đề xuất → Ban điều hành xem xét → RIVA xem xét (nếu cần) → triển khai → báo cáo → nghiệm thu.</p>
        </div>
        {data.can_create && (
          <Link href="/admin/du-an/moi" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">
            <Plus className="size-4" /> Tạo đề xuất
          </Link>
        )}
      </div>

      <form className="grid gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto]">
        <label className="relative block">
          <span className="sr-only">Tìm dự án</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-coal-500" aria-hidden />
          <input name="q" defaultValue={f.q} placeholder="Tên hoặc mã dự án" className="field pl-9" />
        </label>
        <select name="clb" defaultValue={f.club} aria-label="Câu lạc bộ" className="field">
          <option value="">Mọi CLB</option>
          {data.clubs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="loai" defaultValue={f.kind} aria-label="Loại" className="field">
          <option value="">Dự án và kế hoạch</option>
          {PROJECT_KINDS.map((k) => (
            <option key={k} value={k}>
              {PROJECT_KIND_LABELS[k].vi}
            </option>
          ))}
        </select>
        <select name="trang-thai" defaultValue={f.status} aria-label="Trạng thái" className="field">
          <option value="">Mọi trạng thái</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {PROJECT_LABELS[s].vi}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">Lọc</button>
          {filtered && (
            <Link href="/admin/du-an" className="inline-flex h-10 items-center rounded-lg px-3 text-sm text-coal-500 hover:text-coal-900">
              Bỏ lọc
            </Link>
          )}
        </div>
      </form>

      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-coal-500">{filtered ? "Không có mục nào khớp bộ lọc." : "Chưa có dự án hay kế hoạch nào."}</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {data.items.map((p) => (
            <li key={p.id} className="relative grid gap-2 px-4 py-3 hover:bg-coal-100/40 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <Link href={`/admin/du-an/${p.id}`} className="font-medium text-coal-900 after:absolute after:inset-0">
                  {p.name.vi}
                </Link>
                <p className="truncate text-sm text-coal-500">
                  {p.project_code} · {p.club.name} · {p.lead?.name}
                </p>
              </div>
              <p className="text-sm text-coal-700">
                {fmtDay(p.start_date)} – {fmtDay(p.end_date)}
                {p.tasks_total > 0 && (
                  <span className="block text-coal-500">
                    Nhiệm vụ: {p.tasks_done}/{p.tasks_total}
                  </span>
                )}
              </p>
              <div className="flex flex-wrap gap-1.5 md:justify-end">
                {p.overdue && <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">Quá hạn</span>}
                {p.riva_status !== "none" && <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-800">RIVA: {RIVA_LABELS[p.riva_status].vi}</span>}
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", projectTone[p.status])}>{PROJECT_LABELS[p.status].vi}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
