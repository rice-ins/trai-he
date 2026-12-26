import Link from "next/link";
import { Search } from "lucide-react";
import { PORTFOLIO_CATEGORY_LABELS, PORTFOLIO_LABELS } from "@clb/shared/domain/portfolio";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { portfolioTone, type EvidenceRow } from "@/quan-tri/lib/data/portfolio";
import { fmtTime } from "@/quan-tri/lib/data/projects";
import { StatusLinks } from "@/quan-tri/components/admin/library-tabs";

export const metadata = { title: "Hồ sơ & minh chứng" };

/** Hàng chờ xác nhận hồ sơ năng lực (UI21). Mặc định hiện phần chờ xử lý, gửi lâu nhất lên trước */
export default async function EvidencePage({ searchParams }: PageProps<"/admin/minh-chung">) {
  const sp = await searchParams;
  const status = typeof sp["trang-thai"] === "string" ? sp["trang-thai"] : "";
  const q = typeof sp.q === "string" ? sp.q : "";
  const rows = await apiPage<EvidenceRow[]>("/api/portfolio", { query: { status: status === "tat-ca" ? "" : status || "waiting", q } });
  return (
    <main className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">
          Hồ sơ & minh chứng <span className="text-base font-normal text-coal-500">({rows.length})</span>
        </h1>
        <p className="mt-1 text-sm text-coal-500">Nội dung thành viên gửi xác nhận. Hồ sơ của chính bạn do người khác kiểm tra nên không hiện ở đây.</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusLinks base="/admin/minh-chung" current={status} options={[["", "Chờ xử lý"], ["revision", "Yêu cầu bổ sung"], ["verified", "Đã xác nhận"], ["rejected", "Từ chối"], ["tat-ca", "Tất cả"]]} />
        <form className="relative">
          {status && <input type="hidden" name="trang-thai" value={status} />}
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-coal-500" aria-hidden />
          <input name="q" defaultValue={q} placeholder="Tên nội dung, thành viên" aria-label="Tìm" className="field pl-9" />
        </form>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-coal-500">{status || q ? "Không có nội dung nào." : "Không còn nội dung nào chờ xử lý."}</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {rows.map((i) => (
            <li key={i.id} className="relative grid gap-1 px-4 py-3 text-sm hover:bg-coal-100/40 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <Link href={`/admin/minh-chung/${i.id}`} className="font-medium text-coal-900 after:absolute after:inset-0">
                  {i.title}
                </Link>
                <p className="truncate text-coal-500">
                  {i.member?.name} {i.member?.code && `(${i.member.code})`} · {PORTFOLIO_CATEGORY_LABELS[i.category].vi}
                </p>
              </div>
              <p className="text-coal-500">
                {i.club}
                <span className="block">
                  {i.evidence} minh chứng{i.submitted_at && ` · gửi ${fmtTime(i.submitted_at)}`}
                </span>
              </p>
              <span className={cn("justify-self-start rounded-full px-2.5 py-0.5 text-xs font-semibold", portfolioTone[i.status])}>{PORTFOLIO_LABELS[i.status].vi}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
