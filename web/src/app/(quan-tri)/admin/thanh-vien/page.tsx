import Link from "next/link";
import { Download, Search } from "lucide-react";
import { LEVEL_LABELS, LEVELS, MEMBERSHIP_LABELS, MEMBERSHIP_STATUSES } from "@clb/shared/domain/member";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { statusTone, type MemberList } from "@/quan-tri/lib/data/members";

export const metadata = { title: "Thành viên" };

/**
 * Quản lý thành viên (UI17, SRS 3.2C): tìm theo tên, email, trường, mã thành viên; lọc theo CLB, cấp học, trạng thái; xuất Excel.
 * API quyết định phạm vi: chủ nhiệm chỉ thấy thành viên của CLB mình.
 */
export default async function MembersPage({ searchParams }: PageProps<"/admin/thanh-vien">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const f = { q: one("q"), club: one("clb"), level: one("cap-hoc"), status: one("trang-thai"), page: one("trang") };
  const data = await apiPage<MemberList>("/api/members", { query: f });
  const qs = (patch: Record<string, string>) => {
    const p = new URLSearchParams();
    const all = { q: f.q, clb: f.club, "cap-hoc": f.level, "trang-thai": f.status, ...patch };
    for (const [k, v] of Object.entries(all)) if (v) p.set(k, v);
    return p.toString();
  };
  const pages = Math.max(1, Math.ceil(data.total / data.limit));
  const exportQs = new URLSearchParams(Object.entries({ q: f.q, club: f.club, level: f.level, status: f.status }).filter(([, v]) => v)).toString();

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            Thành viên <span className="text-base font-normal text-coal-500">({data.total})</span>
          </h1>
          {!data.all && <p className="mt-1 text-sm text-coal-500">Bạn đang xem thành viên của: {data.clubs.map((c) => c.name).join(", ")}</p>}
        </div>
        <a href={`/admin/thanh-vien/xuat${exportQs ? `?${exportQs}` : ""}`} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-white px-4 text-sm font-semibold hover:border-coal-300">
          <Download className="size-4" /> Xuất Excel
        </a>
      </div>

      <form className="grid gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto]">
        <label className="relative block">
          <span className="sr-only">Tìm thành viên</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-coal-500" aria-hidden />
          <input name="q" defaultValue={f.q} placeholder="Tên, email, trường, mã thành viên" className="field pl-9" />
        </label>
        <select name="clb" defaultValue={f.club} aria-label="Câu lạc bộ" className="field">
          <option value="">Mọi CLB</option>
          {data.clubs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="cap-hoc" defaultValue={f.level} aria-label="Cấp học" className="field">
          <option value="">Mọi cấp học</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {LEVEL_LABELS[l].vi}
            </option>
          ))}
        </select>
        <select name="trang-thai" defaultValue={f.status} aria-label="Trạng thái" className="field">
          <option value="">Mọi trạng thái</option>
          {MEMBERSHIP_STATUSES.map((s) => (
            <option key={s} value={s}>
              {MEMBERSHIP_LABELS[s].vi}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">Lọc</button>
          {(f.q || f.club || f.level || f.status) && (
            <Link href="/admin/thanh-vien" className="inline-flex h-10 items-center rounded-lg px-3 text-sm text-coal-500 hover:text-coal-900">
              Bỏ lọc
            </Link>
          )}
        </div>
      </form>

      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-coal-500">Không có thành viên nào khớp bộ lọc.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {data.items.map((m) => (
            <li key={m.user_id} className="relative grid gap-2 px-4 py-3 hover:bg-coal-100/40 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.4fr)] md:items-center">
              <div className="min-w-0">
                <Link href={`/admin/thanh-vien/${m.user_id}`} className="font-medium text-coal-900 after:absolute after:inset-0">
                  {m.full_name}
                </Link>
                {m.account_status === "locked" && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Đã khoá</span>}
                <p className="truncate text-sm text-coal-500">
                  {m.member_code} · {m.email}
                </p>
              </div>
              <p className="min-w-0 truncate text-sm text-coal-700">
                {m.school}
                <span className="text-coal-500"> · {LEVEL_LABELS[m.level as keyof typeof LEVEL_LABELS]?.vi ?? m.level}</span>
              </p>
              <ul className="flex flex-wrap gap-1.5 md:justify-end">
                {m.memberships.map((x) => (
                  <li key={x.id} className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", statusTone[x.status])}>
                    {x.club.replace(/^CLB /, "")}: {MEMBERSHIP_LABELS[x.status].vi}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Phân trang" className="flex items-center justify-between text-sm">
          {data.page > 1 ? <Link href={`?${qs({ trang: String(data.page - 1) })}`} className="font-medium hover:underline">← Trang trước</Link> : <span />}
          <span className="text-coal-500">
            Trang {data.page} / {pages}
          </span>
          {data.page < pages ? <Link href={`?${qs({ trang: String(data.page + 1) })}`} className="font-medium hover:underline">Trang sau →</Link> : <span />}
        </nav>
      )}
    </main>
  );
}
