import Link from "next/link";
import { ChevronLeft, ExternalLink, FileText } from "lucide-react";
import { PORTFOLIO_ACTION_LABELS, PORTFOLIO_CATEGORY_LABELS, PORTFOLIO_LABELS, type PortfolioAction } from "@clb/shared/domain/portfolio";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { portfolioBar, portfolioTone, type EvidenceDetail } from "@/quan-tri/lib/data/portfolio";
import { fmtDay, fmtTime } from "@/quan-tri/lib/data/projects";
import { ActionBar } from "@/quan-tri/components/admin/action-bar";
import { handlePortfolio } from "../actions";

const box = "rounded-xl border border-line bg-white p-5";
export const metadata = { title: "Kiểm tra minh chứng" };

export default async function EvidenceDetailPage({ params }: PageProps<"/admin/minh-chung/[id]">) {
  const { id } = await params;
  const i = await apiPage<EvidenceDetail>(`/api/portfolio/${encodeURIComponent(id)}`);
  return (
    <main className="space-y-6">
      <div>
        <Link href="/admin/minh-chung" className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> Hồ sơ & minh chứng
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{i.title}</h1>
          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", portfolioTone[i.status])}>{PORTFOLIO_LABELS[i.status].vi}</span>
        </div>
        <p className="mt-1 text-sm text-coal-500">
          {i.member?.name} {i.member?.code && `(${i.member.code})`} · {PORTFOLIO_CATEGORY_LABELS[i.category].vi} · {i.club}
        </p>
      </div>
      <section className={cn(box, "space-y-4 text-sm")}>
        <p className="text-coal-700">
          {i.role && <span className="font-medium">{i.role} · </span>}
          {fmtDay(i.start_date)} – {fmtDay(i.end_date)}
        </p>
        {i.description && <p className="whitespace-pre-line text-coal-700">{i.description}</p>}
        <div>
          <h2 className="font-semibold">Minh chứng</h2>
          <ul className="mt-2 space-y-1.5">
            {i.evidence.map((e) => (
              <li key={e.id}>
                <a href={e.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium underline">
                  {e.kind === "file" ? <FileText className="size-4 shrink-0" aria-hidden /> : <ExternalLink className="size-4 shrink-0" aria-hidden />} {e.name}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-coal-500">Link mở tệp có hạn 5 phút. Hết hạn thì tải lại trang này.</p>
        </div>
        {i.verified_at && (
          <p className="text-green-800">
            {i.verified_by} xác nhận lúc {fmtTime(i.verified_at)}
          </p>
        )}
        <ActionBar actions={portfolioBar(i.actions, i.can_comment)} run={handlePortfolio.bind(null, i.id)} />
      </section>
      <section className={box}>
        <h2 className="font-semibold">Lịch sử</h2>
        <ol className="mt-3 space-y-3 text-sm">
          {i.history.map((h) => (
            <li key={h.id} className="border-l-2 border-line pl-3">
              <p className="font-medium">{h.action === "comment" ? "Nhận xét" : (PORTFOLIO_ACTION_LABELS[h.action as PortfolioAction]?.vi ?? h.action)}</p>
              {h.comment && <p className="whitespace-pre-line text-coal-700">{h.comment}</p>}
              <p className="text-xs text-coal-500">
                {h.actor} · {fmtTime(h.at)}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
