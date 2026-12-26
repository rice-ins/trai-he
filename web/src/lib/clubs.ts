import "server-only";
import type { I18nText } from "@clb/shared/domain/roles";
import { publicGet } from "@/lib/public-api";

export type Club = {
  id: string;
  club_code: string;
  slug: string;
  name: I18nText;
  logo: string;
  /** ảnh bìa; CLB tạo trước khi có trường này thì không có */
  cover?: string;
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

/** Các CLB đang hiện công khai (API đã bỏ CLB ngừng hoạt động) */
export const getClubs = () => publicGet<Club[]>("/api/v1/clubs", []);

type BoardMember = { role: "club_leader" | "club_vice" | "advisor"; name: string };
/** Ban chủ nhiệm và cố vấn của 1 CLB (chỉ họ tên + vai trò) */
export const getClubBoard = async (slug: string) => (await publicGet<{ board?: BoardMember[] }>(`/api/v1/clubs/${encodeURIComponent(slug)}`, {})).board ?? [];

export type PublicAdvisor = { id: string; name: string; position: I18nText; field: I18nText; bio: I18nText; photo: string; clubs: I18nText[] };
/** Cố vấn chuyên môn được chọn hiện công khai */
export const getAdvisors = () => publicGet<PublicAdvisor[]>("/api/v1/advisors", []);
