import "server-only";
import { cookies } from "next/headers";
import type { EventStatus, EventType, RegistrationStatus } from "@clb/shared/domain/event";
import type { I18nText } from "@clb/shared/domain/roles";
import { api, ApiError, SESSION_COOKIE } from "@/quan-tri/lib/api";
import { publicGet } from "@/lib/public-api";

/** Ảnh dùng chung, hoặc mỗi ngôn ngữ một ảnh khi trong ảnh có chữ */
export type LocalImage = string | I18nText;
export const imageOf = (v: LocalImage | undefined, locale: "vi" | "en") => (typeof v === "object" ? v[locale] || v.vi : v) || "";

export type PublicEvent = {
  event_code: string; name: I18nText; type: EventType; club: { name: I18nText; slug: string }; starts_at: string; ends_at: string; register_deadline: string | null; format: "offline" | "online"; location: string;
  audience: "members" | "public"; needs_approval: boolean; banner: LocalImage; status: EventStatus; capacity: number; left: number | null; block: "" | "closed" | "deadline" | "full";
  /** Ghim lên đầu trang chủ và danh sách sự kiện */
  featured?: boolean;
  /** Sự kiện gồm nhiều buổi cách ngày: hiện từng buổi thay cho một khoảng thời gian dài */
  sessions?: EventSession[];
};
export type EventSession = { name: I18nText; starts_at: string; ends_at: string };
export type PublicEventDetail = PublicEvent & {
  content: I18nText; summary: string;
  /** Áp phích đầy đủ, thay cho ảnh bìa ở trang chi tiết */
  poster?: LocalImage;
  /** Đăng ký qua biểu mẫu ngoài (Google Form) thay cho khung đăng ký của web */
  register_url?: string;
  contact?: { name: I18nText; phone: string };
};

/** Sự kiện đang hiện công khai. Số chỗ thay đổi liên tục nên chỉ giữ bản tạm 60 giây */
export const getEvents = (club?: string) => publicGet<PublicEvent[]>(`/api/v1/events${club ? `?club=${encodeURIComponent(club)}` : ""}`, [], 60);
export const getEvent = (code: string) => publicGet<PublicEventDetail | null>(`/api/v1/events/${encodeURIComponent(code)}`, null, 0);
export const isUpcoming = (e: PublicEvent) => e.status !== "ended" && new Date(e.ends_at) > new Date();
/** Sự kiện chưa kết thúc: sự kiện ghim đứng đầu, còn lại gần nhất lên trước (API trả mới nhất trước) */
export const upcomingFirst = (all: PublicEvent[]) => all.filter(isUpcoming).reverse().sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
/** Buổi đang hoặc sắp diễn ra gần nhất (sự kiện một buổi thì là chính nó) */
export const nextSession = (e: PublicEvent) => e.sessions?.find((s) => new Date(s.ends_at) > new Date()) ?? e;
/** Tách sự kiện nhiều buổi thành từng mục để đặt lên lịch tháng */
export const bySession = (all: PublicEvent[]) => all.flatMap((e) => (e.sessions ? e.sessions.map((s) => ({ ...e, ...s })).reverse() : [e]));

/** Có phiên đăng nhập không (chỉ để chọn nút hiển thị; API kiểm tra phiên thật) */
export const signedIn = async () => !!(await cookies()).get(SESSION_COOKIE)?.value;
/** Gọi API theo tài khoản đang đăng nhập; phiên hỏng / hết hạn → null */
export async function mineOrNull<T>(path: string): Promise<T | null> {
  if (!(await signedIn())) return null;
  return api<T>(path).catch((e) => {
    if (e instanceof ApiError && [401, 403, 404].includes(e.status)) return null;
    throw e;
  });
}
export type MyRegistration = { status: RegistrationStatus | ""; attended: boolean };
