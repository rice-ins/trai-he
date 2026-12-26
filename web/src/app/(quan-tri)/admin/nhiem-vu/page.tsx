import Link from "next/link";
import { TASK_LABELS, TASK_STATUSES } from "@clb/shared/domain/project";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { fmtDay, taskTone, type TaskRow } from "@/quan-tri/lib/data/projects";

export const metadata = { title: "Nhiệm vụ" };

/** Mọi nhiệm vụ trong các dự án mình quản lý (UI19): lọc theo dự án, trạng thái, quá hạn. Giao nhiệm vụ mới ở trang dự án */
export default async function TasksPage({ searchParams }: PageProps<"/admin/nhiem-vu">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const f = { project: one("du-an"), status: one("trang-thai") };
  const data = await apiPage<{ items: TaskRow[]; projects: { id: string; name: string; project_code: string }[] }>("/api/tasks", { query: f });
  return (
    <main className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">
          Nhiệm vụ <span className="text-base font-normal text-coal-500">({data.items.length})</span>
        </h1>
        <p className="mt-1 text-sm text-coal-500">Giao nhiệm vụ mới trong trang của từng dự án đã được phê duyệt.</p>
      </div>
      <form className="grid gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-[minmax(0,2fr)_1fr_auto]">
        <select name="du-an" defaultValue={f.project} aria-label="Dự án" className="field">
          <option value="">Mọi dự án</option>
          {data.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.project_code} — {p.name}
            </option>
          ))}
        </select>
        <select name="trang-thai" defaultValue={f.status} aria-label="Trạng thái" className="field">
          <option value="">Mọi trạng thái</option>
          <option value="overdue">{TASK_LABELS.overdue.vi}</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {TASK_LABELS[s].vi}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">Lọc</button>
          {(f.project || f.status) && (
            <Link href="/admin/nhiem-vu" className="inline-flex h-10 items-center rounded-lg px-3 text-sm text-coal-500 hover:text-coal-900">
              Bỏ lọc
            </Link>
          )}
        </div>
      </form>
      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-coal-500">Không có nhiệm vụ nào.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {data.items.map((t) => (
            <li key={t.id} className="relative grid gap-1 px-4 py-3 text-sm hover:bg-coal-100/40 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <Link href={`/admin/nhiem-vu/${t.id}`} className="font-medium text-coal-900 after:absolute after:inset-0">
                  {t.title}
                </Link>
                <p className="truncate text-coal-500">
                  {t.project?.project_code} · {t.project?.name.vi}
                </p>
              </div>
              <p className="text-coal-700">
                {t.assignee?.name}
                <span className="block text-coal-500">
                  Hạn {fmtDay(t.due_date)} · {t.progress}%
                </span>
              </p>
              <span className={cn("justify-self-start rounded-full px-2.5 py-0.5 text-xs font-semibold md:justify-self-end", taskTone[t.display_status])}>{TASK_LABELS[t.display_status].vi}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
