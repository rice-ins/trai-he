import "server-only";
import type { ProjectStatus } from "@clb/shared/domain/project";
import type { I18nText } from "@clb/shared/domain/roles";
import { backendUrl, CONTENT_TAG } from "@/lib/content/load-bundle";

export type PublicProject = { project_code: string; name: I18nText; club: { name: I18nText; slug: string } | null; goals: string; start_date: string; end_date: string; status: ProjectStatus };
export type PublicProjectDetail = PublicProject & { content: string; beneficiaries: string; outputs: string; result: string; team: { name: string; role: "lead" | "member" }[]; progress: number };

const get = async <T>(path: string, fallback: T): Promise<T> => {
  try {
    const res = await fetch(`${backendUrl()}${path}`, { next: { tags: [CONTENT_TAG], revalidate: 600 } });
    return res.ok ? ((await res.json()) as T) : fallback;
  } catch {
    return fallback;
  }
};

/** Dự án công khai đã được phê duyệt. API chưa chạy → danh sách rỗng */
export const getProjects = (club?: string) => get<PublicProject[]>(`/api/v1/projects${club ? `?club=${encodeURIComponent(club)}` : ""}`, []);
export const getProject = (code: string) => get<PublicProjectDetail | null>(`/api/v1/projects/${encodeURIComponent(code)}`, null);
