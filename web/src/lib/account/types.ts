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

export type MyProject = {
  id: string; project_code: string; name: I18nText; club: I18nText | null; lead: string; start_date: string; end_date: string; status: import("@clb/shared/domain/project").ProjectStatus;
  overdue: boolean; goals: string; role: "lead" | "member"; my_tasks: number; my_done: number; public: boolean;
};
export type MyTask = {
  id: string; title: string; project: { id: string; name: I18nText; project_code: string } | null; assigner: { name: string } | null; due_date: string; priority: string;
  status: import("@clb/shared/domain/project").TaskStatus; display_status: import("@clb/shared/domain/project").TaskStatus | "overdue"; progress: number; last_comment: string;
};
export type MyTaskDetail = MyTask & { description: string; result: string; attachments: { file_id: string; name: string; url: string }[]; result_files: { file_id: string; name: string; url: string }[]; actions: string[]; can: { update: boolean } };
export type MyEvent = {
  event_code: string; name: I18nText; starts_at: string; ends_at: string; format: "offline" | "online"; location: string; event_status: import("@clb/shared/domain/event").EventStatus;
  status: import("@clb/shared/domain/event").RegistrationStatus; comment: string; attended_at: string | null; meeting_url: string; can_cancel: boolean; can_survey: boolean; surveyed: boolean;
};
export type MyLoan = { id: string; item_id: string; title: string; authors: string[]; status: string; display_status: import("@clb/shared/domain/library").LoanStatus | "overdue"; due_date: string; comment: string };
