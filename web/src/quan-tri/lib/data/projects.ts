import type { ProjectAction, ProjectKind, ProjectStatus, RivaStatus, TaskAction, TaskStatus } from "@clb/shared/domain/project";
import type { I18nText } from "@clb/shared/domain/roles";

export type Person = { id: string; name: string; code: string };
export type ClubRef = { id: string; name: string; club_code: string };
export type ProjectRow = {
  id: string; project_code: string; kind: ProjectKind; name: I18nText; club: ClubRef; lead: Person | null; start_date: string; end_date: string;
  status: ProjectStatus; riva_status: RivaStatus; needs_riva_review: boolean; visibility: string; overdue: boolean; tasks_total: number; tasks_done: number;
};
export type ProjectList = { items: ProjectRow[]; clubs: ClubRef[]; can_create: boolean };
export type FileRef = { file_id: string; name: string; url: string };
export type TaskRow = {
  id: string; title: string; assignee: Person | null; assigner: Person | null; start_date: string; due_date: string; priority: string;
  status: TaskStatus; display_status: TaskStatus | "overdue"; progress: number; actions?: TaskAction[];
  project?: { id: string; name: I18nText; project_code: string } | null; last_comment?: string;
};
export type ProjectDetail = Omit<ProjectRow, "tasks_total" | "tasks_done"> & {
  partner_clubs: ClubRef[]; advisor: Person | null; goals: string; content: string; beneficiaries: string; cover: string; budget: string; outputs: string;
  last_comment: string; riva_comment: string; result: string; completed_at: string | null; created_at: string;
  attachments: FileRef[]; team: (Person & { role: "lead" | "member" })[]; tasks: TaskRow[]; progress: number;
  history: { id: string; at: string; action: string; previous_status: string; new_status: string; comment: string; actor: string }[];
  actions: ProjectAction[];
  can: { edit: boolean; manage_team: boolean; add_task: boolean; riva_note: boolean };
};
export type TaskDetail = TaskRow & {
  description: string; result: string; last_comment: string; attachments: FileRef[]; result_files: FileRef[];
  project: { id: string; name: I18nText; project_code: string; status: string };
  updates: { id: string; at: string; by: string; action: string; note: string; progress: number | null; new_status: string }[];
  actions: TaskAction[]; can: { edit: boolean; update: boolean };
};
export type ProjectOptions = { clubs: ClubRef[]; all_clubs: ClubRef[]; people: (Person & { advisor: boolean })[] };

export const projectTone: Record<string, string> = {
  draft: "bg-coal-100 text-coal-700", board_review: "bg-brand-100 text-coal-900", riva_review: "bg-sky-100 text-sky-800", revision: "bg-amber-100 text-amber-800",
  approved: "bg-green-50 text-green-700", running: "bg-green-100 text-green-800", reporting: "bg-brand-100 text-coal-900", completed: "bg-coal-900 text-white",
  rejected: "bg-red-50 text-red-700", cancelled: "bg-coal-100 text-coal-500",
};
export const taskTone: Record<string, string> = {
  todo: "bg-coal-100 text-coal-700", doing: "bg-sky-100 text-sky-800", review: "bg-brand-100 text-coal-900", changes: "bg-amber-100 text-amber-800",
  done: "bg-green-100 text-green-800", cancelled: "bg-coal-100 text-coal-500", overdue: "bg-red-50 text-red-700",
};
export const fmtDay = (d: string) => (d ? d.split("-").reverse().join("/") : "—");
export const fmtTime = (d: string) => new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });

import { PROJECT_ACTION_LABELS, PROJECT_RULES, TASK_ACTION_LABELS, TASK_RULES } from "@clb/shared/domain/project";
import type { BarAction } from "@/quan-tri/components/admin/action-bar";

const P_VARIANT: Partial<Record<ProjectAction, BarAction["variant"]>> = { submit: "primary", board_approve: "primary", riva_agree: "primary", start: "primary", report: "primary", accept: "primary", board_reject: "danger", riva_decline: "danger", cancel: "danger" };
const P_COMMENT: Partial<Record<ProjectAction, string>> = {
  board_revise: "Nội dung cần chỉnh sửa (CLB sẽ đọc được)", board_reject: "Lý do không chấp thuận", riva_feedback: "Góp ý chuyên môn của RIVA", riva_decline: "Lý do RIVA không chấp thuận",
  riva_agree: "Nhận xét của RIVA (không bắt buộc)", report: "Báo cáo kết quả: đã làm được gì so với chỉ tiêu đầu ra", return: "Nội dung cần bổ sung", cancel: "Lý do hủy",
};
/** Nút cho các thao tác API cho phép với dự án */
export const projectBar = (actions: ProjectAction[]): BarAction[] =>
  actions.map((a) => ({ action: a, label: PROJECT_ACTION_LABELS[a].vi, variant: P_VARIANT[a], comment: P_COMMENT[a], optional: !PROJECT_RULES[a].comment }));

const T_VARIANT: Partial<Record<TaskAction, BarAction["variant"]>> = { approve: "primary", submit: "primary", cancel: "danger" };
const T_COMMENT: Partial<Record<TaskAction, string>> = { submit: "Kết quả đầu ra (đã làm được gì, link sản phẩm nếu có)", request_changes: "Nội dung cần chỉnh sửa (người thực hiện sẽ đọc được)" };
export const taskBar = (actions: TaskAction[]): BarAction[] =>
  actions.map((a) => ({ action: a, label: TASK_ACTION_LABELS[a].vi, variant: T_VARIANT[a], comment: T_COMMENT[a], optional: !TASK_RULES[a].comment }));
