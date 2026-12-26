import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { EVENT_LABELS, EVENT_STATUSES, EVENT_TYPE_LABELS } from "@clb/shared/domain/event";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { eventTone, type EventRow } from "@/quan-tri/lib/data/events";
import { fmtTime, type ClubRef } from "@/quan-tri/lib/data/projects";

export const metadata = { title: "Sự kiện" };

/** Danh sách sự kiện mình quản lý (UI20) */
export default async function EventsPage({ searchParams }: PageProps<"/admin/su-kien">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const f = { q: one("q"), club: one("clb"), status: one("trang-thai") };
  const data = await apiPage<{ items: EventRow[]; clubs: ClubRef[]; can_create: boolean }>("/api/events", { query: f });
  const filtered = !!(f.q || f.club || f.status);
  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Sự kiện <span className="text-base font-normal text-coal-500">({data.items.length})</span>
        </h1>
        {data.can_create && (
          <Link href="/admin/su-kien/moi" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">
            <Plus className="size-4" /> Tạo sự kiện
          </Link>
        )}
      </div>
      <form className="grid gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_auto]">
        <label className="relative block">
          <span className="sr-only">Tìm sự kiện</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-coal-500" aria-hidden />
          <input name="q" defaultValue={f.q} placeholder="Tên hoặc mã sự kiện" className="field pl-9" />
        </label>
        <select name="clb" defaultValue={f.club} aria-label="Câu lạc bộ" className="field">
          <option value="">Mọi CLB</option>
          {data.clubs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="trang-thai" defaultValue={f.status} aria-label="Trạng thái" className="field">
          <option value="">Mọi trạng thái</option>
          {EVENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {EVENT_LABELS[s].vi}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">Lọc</button>
          {filtered && (
            <Link href="/admin/su-kien" className="inline-flex h-10 items-center rounded-lg px-3 text-sm text-coal-500 hover:text-coal-900">
              Bỏ lọc
            </Link>
          )}
        </div>
      </form>
      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-coal-500">{filtered ? "Không có sự kiện nào khớp bộ lọc." : "Chưa có sự kiện nào."}</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {data.items.map((e) => (
            <li key={e.id} className="relative grid gap-2 px-4 py-3 hover:bg-coal-100/40 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <Link href={`/admin/su-kien/${e.id}`} className="font-medium text-coal-900 after:absolute after:inset-0">
                  {e.name.vi}
                </Link>
                <p className="truncate text-sm text-coal-500">
                  {e.event_code} · {e.club.name} · {EVENT_TYPE_LABELS[e.type].vi}
                </p>
              </div>
              <p className="text-sm text-coal-700">
                {fmtTime(e.starts_at)}
                <span className="block text-coal-500">
                  {e.taken}
                  {e.capacity > 0 && `/${e.capacity}`} đăng ký{e.attended > 0 && ` · ${e.attended} có mặt`}
                </span>
              </p>
              <span className={cn("justify-self-start rounded-full px-2.5 py-0.5 text-xs font-semibold md:justify-self-end", eventTone[e.status])}>{EVENT_LABELS[e.status].vi}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
