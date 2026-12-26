import type { MembershipStatus } from "@clb/shared/domain/member";
import type { I18nText } from "@clb/shared/domain/roles";

export type Membership = {
  id: string;
  status: MembershipStatus;
  last_comment: string;
  member_note: string;
  requested_at: string;
  club: { id: string; name: I18nText; slug: string; club_code: string; logo: string } | null;
};
export type Notice = { id: string; type: string; title: I18nText; body: I18nText; link: string; read_at: string | null; created_at: string };
export type Profile = {
  user_id: string; member_code: string; full_name: string; dob: string; phone: string; school: string; level: string; province: string;
  interests: string[]; bio: string; avatar_url: string; locale: string;
};
export type Me = {
  email: string;
  profile: Profile;
  guardian: { full_name: string; relationship: string; phone: string; email: string } | null;
  completeness: number;
  memberships: Membership[];
  unread: number;
  notifications: Notice[];
};
