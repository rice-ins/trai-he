import "server-only";
import type { I18nText } from "@clb/shared/domain/roles";
import { backendUrl, CONTENT_TAG } from "@/lib/content/load-bundle";

export type Club = {
  id: string;
  club_code: string;
  slug: string;
  name: I18nText;
  logo: string;
  summary: I18nText;
  description: I18nText;
  goals: I18nText;
  audience: I18nText;
  location: I18nText;
  schedule: I18nText;
  requirements: I18nText;
  benefits: I18nText;
  status: "active" | "paused" | "archived";
  recruiting: boolean;
};

/** Các CLB đang hiện công khai (API đã bỏ CLB ngừng hoạt động). API chưa chạy → danh sách rỗng */
export async function getClubs(): Promise<Club[]> {
  try {
    const res = await fetch(`${backendUrl()}/api/v1/clubs`, { next: { tags: [CONTENT_TAG], revalidate: 3600 } });
    return res.ok ? ((await res.json()) as Club[]) : [];
  } catch {
    return [];
  }
}

/** Ban chủ nhiệm và cố vấn của 1 CLB (chỉ họ tên + vai trò) */
export async function getClubBoard(slug: string): Promise<{ role: "club_leader" | "club_vice" | "advisor"; name: string }[]> {
  try {
    const res = await fetch(`${backendUrl()}/api/v1/clubs/${encodeURIComponent(slug)}`, { next: { tags: [CONTENT_TAG], revalidate: 3600 } });
    return res.ok ? (((await res.json()) as { board?: { role: "club_leader" | "club_vice" | "advisor"; name: string }[] }).board ?? []) : [];
  } catch {
    return [];
  }
}

export type PublicAdvisor = { id: string; name: string; position: I18nText; field: I18nText; bio: I18nText; photo: string; clubs: I18nText[] };
/** Cố vấn chuyên môn được chọn hiện công khai */
export async function getAdvisors(): Promise<PublicAdvisor[]> {
  try {
    const res = await fetch(`${backendUrl()}/api/v1/advisors`, { next: { tags: [CONTENT_TAG], revalidate: 3600 } });
    return res.ok ? ((await res.json()) as PublicAdvisor[]) : [];
  } catch {
    return [];
  }
}
