import { REVIEW_LABELS } from "@clb/shared/domain/library";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { libraryTone, type ReviewRow } from "@/quan-tri/lib/data/library";
import { fmtTime } from "@/quan-tri/lib/data/projects";
import { ActionBar } from "@/quan-tri/components/admin/action-bar";
import { LibraryTabs, StatusLinks } from "@/quan-tri/components/admin/library-tabs";
import { moderateReview } from "../actions";

export const metadata = { title: "Đánh giá sách" };

/** Duyệt đánh giá trước khi hiện công khai */
export default async function ReviewsPage({ searchParams }: PageProps<"/admin/thu-vien/danh-gia">) {
  const s = (await searchParams)["trang-thai"];
  const status = typeof s === "string" ? s : "";
  const rows = await apiPage<ReviewRow[]>("/api/library/reviews", { query: { status } });
  return (
    <main className="space-y-5">
      <h1 className="text-2xl font-semibold">Thư viện mở</h1>
      <LibraryTabs current="danh-gia" />
      <StatusLinks base="/admin/thu-vien/danh-gia" current={status} options={[["", "Tất cả"], ["pending", "Chờ duyệt"], ["approved", "Đang hiện"], ["hidden", "Đã ẩn"]]} />
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-coal-500">Không có đánh giá nào.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {rows.map((r) => (
            <li key={r.id} className="space-y-2 px-4 py-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{r.item}</span>
                <span className="text-coal-500">
                  {r.rating}/5 · {r.name} · {fmtTime(r.at)}
                </span>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", libraryTone[r.status])}>{REVIEW_LABELS[r.status].vi}</span>
              </div>
              <p className="whitespace-pre-line text-coal-700">{r.body}</p>
              <ActionBar run={moderateReview.bind(null, r.id)} actions={[...(r.status !== "approved" ? [{ action: "approve", label: "Cho hiện", variant: "primary" as const }] : []), ...(r.status !== "hidden" ? [{ action: "hide", label: "Ẩn", variant: "danger" as const }] : [])]} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
