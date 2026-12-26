"use client";

import { useActionState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PROJECT_KIND_LABELS, PROJECT_KINDS } from "@clb/shared/domain/project";
import { saveProject, saveTask } from "@/app/(quan-tri)/admin/du-an/actions";
import { Button } from "@/quan-tri/components/ui/button";
import type { ProjectDetail, ProjectOptions, TaskDetail } from "@/quan-tri/lib/data/projects";

const L = ({ label, hint, children, wide }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean }) => (
  <label className={`block space-y-1 text-sm font-medium ${wide ? "sm:col-span-2" : ""}`}>
    {label}
    {children}
    {hint && <span className="block text-xs font-normal text-coal-500">{hint}</span>}
  </label>
);

/** Form đề xuất dự án / kế hoạch (SRS 3.4A). Tạo mới: đổi CLB thì tải lại danh sách người của CLB đó */
export function ProjectForm({ project, options, club, kind }: { project: ProjectDetail | null; options: ProjectOptions; club: string; kind: string }) {
  const router = useRouter();
  const path = usePathname();
  const [state, action, pending] = useActionState(saveProject.bind(null, project?.id ?? ""), null);
  const p = project;
  const locked = !!p; // CLB chủ trì và loại không đổi sau khi tạo
  return (
    <form action={action} className="space-y-6 rounded-xl border border-line bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <L label="Loại">
          {locked ? <input type="hidden" name="kind" value={p.kind} /> : null}
          <select name={locked ? undefined : "kind"} defaultValue={p?.kind ?? kind} disabled={locked} className="field disabled:bg-coal-100">
            {PROJECT_KINDS.map((k) => (
              <option key={k} value={k}>
                {PROJECT_KIND_LABELS[k].vi}
              </option>
            ))}
          </select>
        </L>
        <L label="CLB chủ trì">
          {locked ? <input type="hidden" name="club_id" value={p.club.id} /> : null}
          <select name={locked ? undefined : "club_id"} required value={locked ? p.club.id : club} disabled={locked} onChange={(e) => router.replace(`${path}?clb=${e.target.value}`)} className="field disabled:bg-coal-100">
            <option value="">Chọn câu lạc bộ</option>
            {(locked ? [p.club] : options.clubs).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </L>
        <L label="Tên (tiếng Việt)">
          <input name="name_vi" required maxLength={200} defaultValue={p?.name.vi} className="field" />
        </L>
        <L label="Tên tiếng Anh" hint="Có thể bổ sung sau">
          <input name="name_en" maxLength={200} defaultValue={p?.name.en} className="field" />
        </L>
        <L label="Trưởng dự án / người phụ trách" hint={options.people.length ? undefined : "Chọn CLB chủ trì trước"}>
          <select name="lead_id" required defaultValue={p?.lead?.id ?? ""} className="field">
            <option value="">Chọn người</option>
            {options.people.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} {x.code && `(${x.code})`}
              </option>
            ))}
          </select>
        </L>
        <L label="Cố vấn" hint="Không bắt buộc">
          <select name="advisor_id" defaultValue={p?.advisor?.id ?? ""} className="field">
            <option value="">Không có</option>
            {options.people.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} {x.advisor ? "— cố vấn CLB" : ""}
              </option>
            ))}
          </select>
        </L>
        <L label="Ngày bắt đầu">
          <input type="date" name="start_date" required defaultValue={p?.start_date} className="field" />
        </L>
        <L label="Ngày kết thúc dự kiến">
          <input type="date" name="end_date" required defaultValue={p?.end_date} className="field" />
        </L>
        <L label="Mục tiêu" wide>
          <textarea name="goals" required rows={3} maxLength={5000} defaultValue={p?.goals} className="field" />
        </L>
        <L label="Nội dung" wide>
          <textarea name="content" required rows={6} maxLength={20000} defaultValue={p?.content} className="field" />
        </L>
        <L label="Chỉ tiêu đầu ra" wide>
          <textarea name="outputs" required rows={3} maxLength={5000} defaultValue={p?.outputs} className="field" />
        </L>
        <L label="Đối tượng hưởng lợi" hint="Nếu có">
          <textarea name="beneficiaries" rows={2} maxLength={2000} defaultValue={p?.beneficiaries} className="field" />
        </L>
        <L label="Ngân sách dự kiến" hint="Chỉ lưu thông tin, không bắt buộc">
          <input name="budget" maxLength={500} defaultValue={p?.budget} className="field" />
        </L>
        <fieldset className="space-y-2 text-sm sm:col-span-2">
          <legend className="font-medium">CLB phối hợp</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {options.all_clubs.filter((c) => c.id !== (p?.club.id ?? club)).map((c) => (
              <label key={c.id} className="inline-flex items-center gap-2">
                <input type="checkbox" name="partner_club_ids" value={c.id} defaultChecked={p?.partner_clubs.some((x) => x.id === c.id)} /> {c.name}
              </label>
            ))}
          </div>
        </fieldset>
        <L label="Mức độ hiển thị" hint="Công khai: hiện trên trang web sau khi được phê duyệt (không hiện ngân sách, tệp đính kèm)">
          <select name="visibility" defaultValue={p?.visibility ?? "internal"} className="field">
            <option value="internal">Nội bộ</option>
            <option value="public">Công khai</option>
          </select>
        </L>
        <label className="flex items-start gap-2 self-center text-sm">
          <input type="checkbox" name="needs_riva_review" defaultChecked={p?.needs_riva_review} className="mt-1" />
          <span>
            <span className="font-medium">Cần RIVA xem xét / cố vấn / bảo trợ</span>
            <span className="block text-xs text-coal-500">Sau khi Ban điều hành kiểm tra, đề xuất sẽ được chuyển cho Đại diện RIVA. Không phải hoạt động nào cũng cần.</span>
          </span>
        </label>
      </div>
      {state && !state.ok && <p className="text-sm text-red-600">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Đang lưu…" : p ? "Lưu thay đổi" : "Lưu bản nháp"}
      </Button>
    </form>
  );
}

/** Form giao / sửa nhiệm vụ (SRS 3.4C) */
export function TaskForm({ projectId, task, team }: { projectId: string; task?: TaskDetail; team: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveTask.bind(null, projectId, task?.id ?? ""), null);
  return (
    <form action={action} key={state?.ok ? "saved" : "form"} className="grid gap-3 sm:grid-cols-2">
      <L label="Tên nhiệm vụ" wide>
        <input name="title" required maxLength={200} defaultValue={task?.title} className="field" />
      </L>
      <L label="Người thực hiện" hint="Phải là thành viên dự án">
        <select name="assignee_id" required defaultValue={task?.assignee?.id ?? ""} className="field">
          <option value="">Chọn người</option>
          {team.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </L>
      <L label="Mức độ ưu tiên">
        <select name="priority" defaultValue={task?.priority ?? "normal"} className="field">
          <option value="low">Thấp</option>
          <option value="normal">Bình thường</option>
          <option value="high">Cao</option>
        </select>
      </L>
      <L label="Ngày bắt đầu">
        <input type="date" name="start_date" defaultValue={task?.start_date} className="field" />
      </L>
      <L label="Hạn hoàn thành">
        <input type="date" name="due_date" required defaultValue={task?.due_date} className="field" />
      </L>
      <L label="Mô tả công việc" wide>
        <textarea name="description" rows={3} maxLength={5000} defaultValue={task?.description} className="field" />
      </L>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>
          {task ? "Lưu nhiệm vụ" : "Giao nhiệm vụ"}
        </Button>
        {state && <p className={state.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{state.ok ? "Đã lưu." : state.error}</p>}
      </div>
    </form>
  );
}
