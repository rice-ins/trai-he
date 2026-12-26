import { EVENT_ACTION_LABELS, EVENT_RULES, type EventAction, type EventStatus, type EventType, type RegistrationStatus } from "@clb/shared/domain/event";
import type { I18nText } from "@clb/shared/domain/roles";
import type { BarAction } from "@/quan-tri/components/admin/action-bar";
import type { ClubRef, Person } from "./projects";

export type EventRow = { id: string; event_code: string; name: I18nText; type: EventType; club: ClubRef; starts_at: string; ends_at: string; status: EventStatus; capacity: number; taken: number; attended: number };
export type EventDetail = Omit<EventRow, "attended"> & {
  owner: Person | null; project: { id: string; name: string } | null; register_deadline: string | null; form: { starts_at: string; ends_at: string; register_deadline: string };
  format: "offline" | "online"; location: string; meeting_url: string; audience: "members" | "public"; needs_approval: boolean; registration_open: boolean; content: I18nText; banner: string; last_comment: string; summary: string;
  registrations: { id: string; name: string; code: string; guest: boolean; email: string; phone: string; status: RegistrationStatus; at: string; attended_at: string | null; checkin_method: string; comment: string }[];
  survey: { count: number; average: number; comments: { rating: number; comment: string }[] };
  history: { id: string; at: string; action: string; new_status: string; comment: string; actor: string }[];
  actions: EventAction[]; checkin_path: string; can: { edit: boolean };
};
export type EventOptions = { clubs: ClubRef[]; people: Person[]; projects: { id: string; name: string }[] };

export const eventTone: Record<string, string> = {
  draft: "bg-coal-100 text-coal-700", pending: "bg-brand-100 text-coal-900", approved: "bg-green-100 text-green-800", ongoing: "bg-sky-100 text-sky-800", ended: "bg-coal-900 text-white", cancelled: "bg-red-50 text-red-700",
  confirmed: "bg-green-100 text-green-800", rejected: "bg-red-50 text-red-700",
};
const VARIANT: Partial<Record<EventAction, BarAction["variant"]>> = { submit: "primary", approve: "primary", start: "primary", finish: "primary", cancel: "danger" };
const COMMENT: Partial<Record<EventAction, string>> = { return: "Nội dung cần sửa", cancel: "Lý do hủy (gửi cho người đã đăng ký)", finish: "Tổng kết ngắn, hiện trên trang sự kiện (không bắt buộc)" };
export const eventBar = (actions: EventAction[]): BarAction[] => actions.map((a) => ({ action: a, label: EVENT_ACTION_LABELS[a].vi, variant: VARIANT[a], comment: COMMENT[a], optional: !EVENT_RULES[a].comment }));
