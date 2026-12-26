import type { MembershipStatus } from "@clb/shared/domain/member";

export type MemberRow = {
  user_id: string; member_code: string; full_name: string; email: string; account_status: "active" | "locked"; phone: string; dob: string;
  school: string; level: string; province: string; created_at: string;
  memberships: { id: string; club_id: string; club: string; club_code: string; status: MembershipStatus }[];
};
export type ClubRef = { id: string; name: string; club_code: string };
export type MemberList = { items: MemberRow[]; total: number; page: number; limit: number; clubs: ClubRef[]; all: boolean };
export type MemberDetail = {
  user_id: string; email: string; account_status: "active" | "locked";
  profile: { member_code: string; full_name: string; dob: string; phone: string; school: string; level: string; province: string; interests: string[]; bio: string; avatar_url: string; created_at: string };
  guardian: { full_name: string; relationship: string; phone: string; email: string } | null;
  memberships: { id: string; club_id: string; club: string; status: MembershipStatus; last_comment: string; member_note: string; requested_at: string }[];
  history: { id: string; at: string; club: string; action: string; previous_status: string; new_status: string; comment: string; actor: string }[];
  clubs: ClubRef[];
  all: boolean;
};

export const statusTone: Record<string, string> = {
  pending: "bg-brand-100 text-coal-900",
  need_info: "bg-amber-100 text-amber-800",
  rejected: "bg-red-50 text-red-700",
  active: "bg-green-100 text-green-800",
  suspended: "bg-coal-100 text-coal-700",
  left: "bg-coal-100 text-coal-500",
};
