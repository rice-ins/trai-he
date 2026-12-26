import { LOAN_LABELS } from "@clb/shared/domain/library";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { libraryTone, type LoanRow } from "@/quan-tri/lib/data/library";
import { fmtDay, fmtTime } from "@/quan-tri/lib/data/projects";
import { ActionBar } from "@/quan-tri/components/admin/action-bar";
import { LibraryTabs, StatusLinks } from "@/quan-tri/components/admin/library-tabs";
import { handleLoan } from "../actions";

export const metadata = { title: "Mượn trả" };

export default async function LoansPage({ searchParams }: PageProps<"/admin/thu-vien/muon-tra">) {
  const s = (await searchParams)["trang-thai"];
  const status = typeof s === "string" ? s : "";
  const rows = await apiPage<LoanRow[]>("/api/library/loans", { query: { status } });
  return (
    <main className="space-y-5">
      <h1 className="text-2xl font-semibold">Thư viện mở</h1>
      <LibraryTabs current="muon-tra" />
      <StatusLinks base="/admin/thu-vien/muon-tra" current={status} options={[["", "Tất cả"], ["requested", "Chờ nhận sách"], ["borrowed", "Đang mượn"], ["overdue", "Quá hạn trả"], ["returned", "Đã trả"]]} />
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-coal-500">Không có lượt mượn nào.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {rows.map((l) => (
            <li key={l.id} className="grid gap-2 px-4 py-3 text-sm md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-start">
              <div className="min-w-0">
                <p className="font-medium">{l.item}</p>
                <p className="text-coal-500">
                  {l.person?.name} {l.person?.code && `(${l.person.code})`} · yêu cầu {fmtTime(l.at)}
                </p>
              </div>
              <div>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", libraryTone[l.display_status])}>{LOAN_LABELS[l.display_status].vi}</span>
                {l.status === "borrowed" && <p className="mt-1 text-coal-500">Hạn trả {fmtDay(l.due_date)}</p>}
                {l.comment && <p className="mt-1 text-coal-500">{l.comment}</p>}
              </div>
              <ActionBar
                run={handleLoan.bind(null, l.id)}
                actions={
                  l.status === "requested"
                    ? [{ action: "lend", label: "Giao sách (14 ngày)", variant: "primary" }, { action: "reject", label: "Từ chối", variant: "danger", comment: "Lý do (người mượn đọc được)" }]
                    : l.status === "borrowed"
                      ? [{ action: "return", label: "Đã nhận lại sách", variant: "primary" }]
                      : []
                }
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
