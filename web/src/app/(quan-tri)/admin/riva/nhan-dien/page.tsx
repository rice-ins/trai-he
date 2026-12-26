import { BRAND_LABELS } from "@clb/shared/domain/portfolio";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { fmtTime } from "@/quan-tri/lib/data/projects";
import { ActionBar } from "@/quan-tri/components/admin/action-bar";
import { BrandForm } from "@/quan-tri/components/admin/riva-forms";
import { decideBrand } from "../actions";

export const metadata = { title: "Dùng tên, logo RIVA" };
type Row = { id: string; title: string; purpose: string; club: string; status: "pending" | "approved" | "declined"; comment: string; by: string; at: string; decided_by: string; decided_at: string | null; attachment: { name: string; url: string } | null };
const tone = { pending: "bg-brand-100 text-coal-900", approved: "bg-green-100 text-green-800", declined: "bg-red-50 text-red-700" };

/** Kiểm soát việc dùng tên và logo RIVA (RIVA08): CLB xin phép trước khi in / đăng, Đại diện RIVA quyết định */
export default async function BrandPage() {
  const data = await apiPage<{ items: Row[]; clubs: { id: string; name: string }[]; can_decide: boolean }>("/api/riva/brand");
  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dùng tên, logo RIVA</h1>
        <p className="mt-1 text-sm text-coal-500">Mọi ấn phẩm, bài đăng có tên hoặc logo RIVA cần được Đại diện RIVA đồng ý trước khi công bố.</p>
      </div>
      {data.clubs.length > 0 && (
        <details className="rounded-xl border border-line bg-white p-5">
          <summary className="cursor-pointer font-semibold">Gửi yêu cầu mới</summary>
          <div className="mt-4">
            <BrandForm clubs={data.clubs} />
          </div>
        </details>
      )}
      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-coal-500">Chưa có yêu cầu nào.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {data.items.map((b) => (
            <li key={b.id} className="space-y-2 p-5 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-medium">{b.title}</span>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", tone[b.status])}>{BRAND_LABELS[b.status].vi}</span>
              </div>
              <p className="text-coal-500">
                {b.club} · {b.by} gửi {fmtTime(b.at)}
              </p>
              <p className="whitespace-pre-line text-coal-700">{b.purpose}</p>
              {b.attachment && (
                <a href={b.attachment.url} target="_blank" rel="noopener noreferrer" className="inline-block font-medium underline">
                  {b.attachment.name}
                </a>
              )}
              {b.decided_at && (
                <p className="text-coal-500">
                  {b.decided_by} trả lời {fmtTime(b.decided_at)}
                  {b.comment && `: ${b.comment}`}
                </p>
              )}
              {data.can_decide && b.status === "pending" && (
                <ActionBar
                  run={decideBrand.bind(null, b.id)}
                  actions={[{ action: "approve", label: "Cho phép dùng", variant: "primary", comment: "Lưu ý khi dùng (không bắt buộc)", optional: true }, { action: "decline", label: "Không cho phép", variant: "danger", comment: "Lý do (CLB đọc được)" }]}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
