import "server-only";
import { cookies } from "next/headers";
import type { EventStatus, EventType, RegistrationStatus } from "@clb/shared/domain/event";
import type { I18nText } from "@clb/shared/domain/roles";
import { api, ApiError, SESSION_COOKIE } from "@/quan-tri/lib/api";
import { backendUrl, CONTENT_TAG } from "@/lib/content/load-bundle";

export type PublicEvent = {
  event_code: string; name: I18nText; type: EventType; club: { name: I18nText; slug: string }; starts_at: string; ends_at: string; register_deadline: string | null; format: "offline" | "online"; location: string;
  audience: "members" | "public"; needs_approval: boolean; banner: string; status: EventStatus; capacity: number; left: number | null; block: "" | "closed" | "deadline" | "full";
};
export type PublicEventDetail = PublicEvent & { content: I18nText; summary: string };

/** Sự kiện đang hiện công khai. Số chỗ thay đổi liên tục nên chỉ giữ bản tạm 60 giây */
export async function getEvents(club?: string): Promise<PublicEvent[]> {
  try {
    const res = await fetch(`${backendUrl()}/api/v1/events${club ? `?club=${encodeURIComponent(club)}` : ""}`, { next: { tags: [CONTENT_TAG], revalidate: 60 } });
    return res.ok ? ((await res.json()) as PublicEvent[]) : [];
  } catch {
    return [];
  }
}
export async function getEvent(code: string): Promise<PublicEventDetail | null> {
  const res = await fetch(`${backendUrl()}/api/v1/events/${encodeURIComponent(code)}`, { cache: "no-store" }).catch(() => null);
  return res?.ok ? ((await res.json()) as PublicEventDetail) : null;
}
export const isUpcoming = (e: PublicEvent) => e.status !== "ended" && new Date(e.ends_at) > new Date();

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
