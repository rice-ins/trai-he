import "server-only";
import type { ProjectStatus } from "@clb/shared/domain/project";
import type { I18nText } from "@clb/shared/domain/roles";
import { publicGet } from "@/lib/public-api";

export type PublicProject = { project_code: string; name: I18nText; club: { name: I18nText; slug: string } | null; goals: string; cover?: string; start_date: string; end_date: string; status: ProjectStatus };
export type PublicProjectDetail = PublicProject & { content: string; beneficiaries: string; outputs: string; result: string; team: { name: string; role: "lead" | "member" }[]; progress: number };

/** Dự án công khai đã được phê duyệt */
export const getProjects = (club?: string) => publicGet<PublicProject[]>(`/api/v1/projects${club ? `?club=${encodeURIComponent(club)}` : ""}`, [], 600);
export const getProject = (code: string) => publicGet<PublicProjectDetail | null>(`/api/v1/projects/${encodeURIComponent(code)}`, null, 600);
