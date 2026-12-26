import type { LibraryKind, LoanStatus, ReviewStatus, Rights } from "@clb/shared/domain/library";
import type { I18nText } from "@clb/shared/domain/roles";
import type { Person } from "./projects";

export type Category = { id: string; name: I18nText };
export type LibraryList = {
  items: { id: string; kind: LibraryKind; title: string; authors: string[]; category: string; copies_total: number; copies_out: number; has_file: boolean; published: boolean }[];
  categories: Category[]; pending_reviews: number; requested_loans: number;
};
export type LibraryDetail = {
  id: string; kind: LibraryKind; title: string; authors: string[]; topics: string[]; category_id: string; language: string; publisher: string; year: number | null; intro: I18nText; cover: string;
  copies_total: number; copies_out: number; rights: Rights; rights_note: string; file_access: string; published: boolean; file: { name: string; url: string } | null; categories: Category[];
};
export type LoanRow = { id: string; item: string; person: Person | null; status: LoanStatus; display_status: LoanStatus | "overdue"; due_date: string; at: string; borrowed_at: string | null; returned_at: string | null; comment: string };
export type ReviewRow = { id: string; item: string; name: string; rating: number; body: string; status: ReviewStatus; at: string };

export const libraryTone: Record<string, string> = {
  requested: "bg-brand-100 text-coal-900", borrowed: "bg-sky-100 text-sky-800", returned: "bg-green-100 text-green-800", rejected: "bg-red-50 text-red-700", cancelled: "bg-coal-100 text-coal-500", overdue: "bg-red-50 text-red-700",
  pending: "bg-brand-100 text-coal-900", approved: "bg-green-100 text-green-800", hidden: "bg-coal-100 text-coal-500",
};
