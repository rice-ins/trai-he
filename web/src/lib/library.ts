import "server-only";
import type { LibraryKind, Rights } from "@clb/shared/domain/library";
import type { I18nText } from "@clb/shared/domain/roles";
import { backendUrl, CONTENT_TAG } from "@/lib/content/load-bundle";

export type LibraryCard = { id: string; kind: LibraryKind; title: string; authors: string[]; topics: string[]; category: I18nText | null; cover: string; language: string; year: number | null; copies_total: number; copies_left: number; has_file: boolean; rating: { count: number; average: number } };
export type LibraryPage = { items: LibraryCard[]; total: number; page: number; pages: number; categories: { id: string; name: I18nText }[]; topics: string[] };
export type LibraryItemDetail = LibraryCard & { intro: I18nText; publisher: string; rights: Rights; rights_note: string; file_name: string; file_access: string; file_url: string; reviews: { id: string; name: string; rating: number; body: string; at: string }[] };

export async function searchLibrary(query: Record<string, string>): Promise<LibraryPage> {
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v)).toString();
  try {
    const res = await fetch(`${backendUrl()}/api/v1/library${qs ? `?${qs}` : ""}`, { next: { tags: [CONTENT_TAG], revalidate: 60 } });
    if (res.ok) return (await res.json()) as LibraryPage;
  } catch {}
  return { items: [], total: 0, page: 1, pages: 1, categories: [], topics: [] };
}
/** Không giữ bản tạm: link tải tệp chỉ có hạn 5 phút */
export async function getLibraryItem(id: string): Promise<LibraryItemDetail | null> {
  const res = await fetch(`${backendUrl()}/api/v1/library/${encodeURIComponent(id)}`, { cache: "no-store" }).catch(() => null);
  return res?.ok ? ((await res.json()) as LibraryItemDetail) : null;
}
