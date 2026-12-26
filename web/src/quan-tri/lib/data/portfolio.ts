import { PORTFOLIO_ACTION_LABELS, PORTFOLIO_RULES, type PortfolioAction, type PortfolioCategory, type PortfolioStatus } from "@clb/shared/domain/portfolio";
import type { BarAction } from "@/quan-tri/components/admin/action-bar";
import type { Person } from "./projects";

export type EvidenceRow = { id: string; title: string; category: PortfolioCategory; member: Person | null; club: string; status: PortfolioStatus; evidence: number; submitted_at: string | null };
export type EvidenceDetail = {
  id: string; title: string; category: PortfolioCategory; role: string; description: string; start_date: string; end_date: string; status: PortfolioStatus; last_comment: string; member: Person | null; club: string; verified_by: string; verified_at: string | null;
  evidence: { id: string; kind: "file" | "link"; name: string; url: string }[]; history: { id: string; at: string; action: string; new_status: string; comment: string; actor: string }[]; actions: PortfolioAction[]; can_comment: boolean;
};
export const portfolioTone: Record<string, string> = { submitted: "bg-brand-100 text-coal-900", under_review: "bg-sky-100 text-sky-800", verified: "bg-green-100 text-green-800", rejected: "bg-red-50 text-red-700", revision: "bg-amber-100 text-amber-800", self_declared: "bg-coal-100 text-coal-700", draft: "bg-coal-100 text-coal-500" };

const VARIANT: Partial<Record<PortfolioAction, BarAction["variant"]>> = { verify: "primary", reject: "danger" };
export const portfolioBar = (actions: PortfolioAction[], canComment: boolean): BarAction[] => [
  ...actions.map((a) => ({ action: a, label: PORTFOLIO_ACTION_LABELS[a].vi, variant: VARIANT[a], comment: PORTFOLIO_RULES[a].comment ? (a === "reject" ? "Lý do (thành viên đọc được)" : "Nội dung cần bổ sung (thành viên đọc được)") : undefined })),
  ...(canComment ? [{ action: "comment", label: "Nhận xét", comment: "Nhận xét (thành viên đọc được trong thông báo)" }] : []),
];
