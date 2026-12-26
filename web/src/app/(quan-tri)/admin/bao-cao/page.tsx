import Link from "next/link";
import { Download } from "lucide-react";
import { EVENT_LABELS, type EventStatus } from "@clb/shared/domain/event";
import { PROJECT_LABELS, RIVA_LABELS, todayVN, type ProjectStatus, type RivaStatus } from "@clb/shared/domain/project";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { fmtDay, fmtTime } from "@/quan-tri/lib/data/projects";
import { PrintButton } from "@/components/portfolio/print-button";

export const metadata = { title: "Báo cáo" };

type Totals = { members: number; new_members: number; projects: number; projects_done: number; tasks_done: number; tasks_overdue: number; events: number; attended: number; verified: number };
type Report = {
  from: string; to: string; club: string; clubs: { id: string; name: string }[]; totals: Totals; by_club: (Totals & { id: string; club: string })[];
  projects: { project_code: string; name: string; club: string; lead: string; start_date: string; end_date: string; status: ProjectStatus; riva_status: RivaStatus; riva_comment: string; result: string }[];
  events: { event_code: string; name: string; club: string; starts_at: string; status: EventStatus; registered: number; attended: number; rating: number | null }[];
};
const COLS: [keyof Totals, string][] = [["members", "Lượt thành viên"], ["new_members", "Thành viên mới"], ["projects", "Dự án"], ["projects_done", "Đã nghiệm thu"], ["tasks_done", "Nhiệm vụ xong"], ["tasks_overdue", "Nhiệm vụ quá hạn"], ["events", "Sự kiện"], ["attended", "Lượt có mặt"], ["verified", "Hồ sơ xác nhận"]];

/** Kỳ chọn nhanh: tháng này, tháng trước, quý này, năm nay */
function presets(today: string) {
  const [y, m] = today.split("-").map(Number);
  const iso = (yy: number, mm: number, dd: number) => new Date(Date.UTC(yy, mm, dd)).toISOString().slice(0, 10);
  const q = Math.floor((m - 1) / 3) * 3;
  return [
    { label: "Tháng này", from: iso(y, m - 1, 1), to: iso(y, m, 0) },
    { label: "Tháng trước", from: iso(y, m - 2, 1), to: iso(y, m - 1, 0) },
    { label: "Quý này", from: iso(y, q, 1), to: iso(y, q + 3, 0) },
    { label: "Năm nay", from: iso(y, 0, 1), to: iso(y, 12, 0) },
  ];
}

/** Báo cáo thống kê (UI23, RIVA07): lọc theo kỳ và CLB, xuất Excel hoặc in / lưu PDF đúng phần đang xem */
export default async function ReportsPage({ searchParams }: PageProps<"/admin/bao-cao">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const list = presets(todayVN());
  const f = { from: one("tu") || list[0].from, to: one("den") || list[0].to, club: one("clb") };
  const d = await apiPage<Report>("/api/reports", { query: f });
  const qs = (p: { from: string; to: string }) => `?${new URLSearchParams({ tu: p.from, den: p.to, ...(f.club && { clb: f.club }) })}`;
  const btn = "inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-white px-4 text-sm font-semibold hover:border-coal-300";
  const th = "px-3 py-2 text-left text-xs font-semibold text-coal-500";
  const td = "px-3 py-2 align-top";
  const clubName = d.clubs.find((c) => c.id === f.club)?.name ?? "Tất cả câu lạc bộ";
  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Báo cáo hoạt động</h1>
          <p className="mt-1 text-sm text-coal-500">
            {fmtDay(d.from)} – {fmtDay(d.to)} · {clubName}
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <a href={`/admin/bao-cao/xuat?${new URLSearchParams({ from: d.from, to: d.to, ...(f.club && { club: f.club }) })}`} className={btn}>
            <Download className="size-4" /> Xuất Excel
          </a>
          <PrintButton label="In / lưu PDF" className={btn} />
        </div>
      </div>
      <div className="space-y-3 rounded-xl border border-line bg-white p-4 print:hidden">
        <div className="flex flex-wrap gap-2">
          {list.map((p) => (
            <Link key={p.label} href={qs(p)} className={cn("rounded-full border px-3 py-1 text-sm", p.from === d.from && p.to === d.to ? "border-coal-900 bg-coal-900 text-white" : "border-line hover:border-coal-300")}>
              {p.label}
            </Link>
          ))}
        </div>
        <form className="grid gap-3 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end">
          <label className="block space-y-1 text-sm font-medium">
            Từ ngày
            <input type="date" name="tu" defaultValue={d.from} className="field" />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            Đến ngày
            <input type="date" name="den" defaultValue={d.to} className="field" />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            Câu lạc bộ
            <select name="clb" defaultValue={f.club} className="field">
              <option value="">Tất cả</option>
              {d.clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">Xem</button>
        </form>
      </div>
      <section className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-sm">
          <caption className="px-4 pt-4 pb-2 text-left font-semibold">Tổng hợp theo câu lạc bộ</caption>
          <thead className="border-b border-line">
            <tr>
              <th className={cn(th, "px-4")}>Câu lạc bộ</th>
              {COLS.map(([k, label]) => (
                <th key={k} className={cn(th, "text-right")}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {d.by_club.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-2 font-medium">{c.club}</td>
                {COLS.map(([k]) => (
                  <td key={k} className={cn(td, "text-right tabular-nums", c[k] === 0 && "text-coal-500")}>
                    {c[k]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {d.by_club.length > 1 && (
            <tfoot className="border-t-2 border-line font-semibold">
              <tr>
                <td className="px-4 py-2">Tổng cộng</td>
                {COLS.map(([k]) => (
                  <td key={k} className={cn(td, "text-right tabular-nums")}>
                    {d.totals[k]}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
        <p className="px-4 py-3 text-xs text-coal-500">Lượt thành viên là số hiện tại; một người ở hai CLB được tính hai lượt. Các cột còn lại tính trong kỳ báo cáo.</p>
      </section>
      <section className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-sm">
          <caption className="px-4 pt-4 pb-2 text-left font-semibold">Dự án trong kỳ ({d.projects.length})</caption>
          <thead className="border-b border-line">
            <tr>
              {["Dự án", "Câu lạc bộ", "Thời gian", "Trạng thái", "RIVA"].map((h) => (
                <th key={h} className={cn(th, "first:px-4")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {d.projects.map((p) => (
              <tr key={p.project_code}>
                <td className="px-4 py-2 align-top">
                  <span className="font-medium">{p.name}</span>
                  <span className="block text-xs text-coal-500">
                    {p.project_code} · {p.lead}
                  </span>
                  {p.result && <span className="mt-1 block text-xs text-coal-700">Kết quả: {p.result}</span>}
                </td>
                <td className={td}>{p.club}</td>
                <td className={cn(td, "whitespace-nowrap")}>
                  {fmtDay(p.start_date)} – {fmtDay(p.end_date)}
                </td>
                <td className={td}>{PROJECT_LABELS[p.status].vi}</td>
                <td className={td}>
                  {p.riva_status === "none" ? "—" : RIVA_LABELS[p.riva_status].vi}
                  {p.riva_comment && <span className="block text-xs text-coal-500">{p.riva_comment}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {d.projects.length === 0 && <p className="px-4 pb-4 text-sm text-coal-500">Không có dự án nào để hiện chi tiết trong kỳ này.</p>}
      </section>
      <section className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-sm">
          <caption className="px-4 pt-4 pb-2 text-left font-semibold">Sự kiện trong kỳ ({d.events.length})</caption>
          <thead className="border-b border-line">
            <tr>
              {["Sự kiện", "Câu lạc bộ", "Bắt đầu", "Trạng thái", "Đăng ký", "Có mặt", "Khảo sát"].map((h) => (
                <th key={h} className={cn(th, "first:px-4")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {d.events.map((e) => (
              <tr key={e.event_code}>
                <td className="px-4 py-2 align-top">
                  <span className="font-medium">{e.name}</span>
                  <span className="block text-xs text-coal-500">{e.event_code}</span>
                </td>
                <td className={td}>{e.club}</td>
                <td className={cn(td, "whitespace-nowrap")}>{fmtTime(e.starts_at)}</td>
                <td className={td}>{EVENT_LABELS[e.status].vi}</td>
                <td className={td}>{e.registered}</td>
                <td className={td}>{e.attended}</td>
                <td className={td}>{e.rating ? `${e.rating}/5` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {d.events.length === 0 && <p className="px-4 pb-4 text-sm text-coal-500">Không có sự kiện nào trong kỳ này.</p>}
      </section>
    </main>
  );
}
