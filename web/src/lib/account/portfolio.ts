import type { PortfolioAction, PortfolioCategory, PortfolioStatus } from "@clb/shared/domain/portfolio";
import type { I18nText } from "@clb/shared/domain/roles";

export type PortfolioItem = {
  id: string; category: PortfolioCategory; title: string; role: string; description: string; start_date: string; end_date: string; club: { id: string; name: I18nText } | null; project_id: string; event_id: string;
  status: PortfolioStatus; visibility: "private" | "public"; source: "" | "project" | "event"; last_comment: string; verified_at: string | null; verified_by: string;
  evidence: { id: string; kind: "file" | "link"; name: string; url: string }[]; actions: PortfolioAction[]; editable: boolean; shareable: boolean;
};
export type Share = { enabled: boolean; token: string; show_school: boolean; show_bio: boolean; show_clubs: boolean };
export type Portfolio = { items: PortfolioItem[]; clubs: { id: string; name: I18nText }[]; projects: { id: string; name: I18nText }[]; events: { id: string; name: I18nText }[]; share: Share };
export type SharedPortfolio = {
  full_name: string; school: string; bio: string; clubs: I18nText[];
  items: { id: string; category: PortfolioCategory; title: string; role: string; description: string; start_date: string; end_date: string; club: I18nText | null; verified: boolean; verified_at: string | null }[];
};
