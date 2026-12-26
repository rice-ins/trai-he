import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PRIORITY_LABELS, TASK_ACTION_LABELS, TASK_LABELS, type TaskAction } from "@clb/shared/domain/project";
import { apiMaybe, apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { fmtDay, fmtTime, taskBar, taskTone, type ProjectDetail, type TaskDetail } from "@/quan-tri/lib/data/projects";
import { ActionBar, UploadButton } from "@/quan-tri/components/admin/action-bar";
import { TaskForm } from "@/quan-tri/components/admin/project-form";
import { transitionTask } from "../../du-an/actions";

const box = "rounded-xl border border-line bg-white p-5";
const LOG: Record<string, string> = { create: "Giao nhiệm vụ", progress: "Cập nhật tiến độ" };

/** Chi tiết 1 nhiệm vụ: mô tả, sản phẩm đã nộp, nhật ký, xác nhận / yêu cầu chỉnh sửa */
export default async function TaskPage({ params }: PageProps<"/admin/nhiem-vu/[id]">) {
  const { id } = await params;
  const t = await apiPage<TaskDetail>(`/api/tasks/${encodeURIComponent(id)}`);
  const project = t.can.edit ? await apiMaybe<ProjectDetail>(`/api/projects/${t.project.id}`) : null;
  const files = (title: string, list: TaskDetail["attachments"]) =>
    list.length > 0 && (
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <ul className="mt-1 space-y-1 text-sm">
          {list.map((a) => (
            <li key={a.file_id}>
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                {a.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  return (
    <main className="space-y-6">
      <div>
        <Link href={`/admin/du-an/${t.project.id}`} className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> {t.project.project_code} — {t.project.name.vi}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{t.title}</h1>
          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", taskTone[t.display_status])}>{TASK_LABELS[t.display_status].vi}</span>
        </div>
        <p className="mt-1 text-sm text-coal-500">
          {t.assignee?.name} thực hiện · {t.assigner?.name} giao · hạn {fmtDay(t.due_date)} · ưu tiên {PRIORITY_LABELS[t.priority as keyof typeof PRIORITY_LABELS]?.vi.toLowerCase()} · {t.progress}%
        </p>
      </div>

      <section className={cn(box, "space-y-4")}>
        {t.description && <p className="text-sm whitespace-pre-line text-coal-700">{t.description}</p>}
        {files("Tài liệu kèm theo", t.attachments)}
        {t.result && (
          <div className="rounded-lg bg-green-50 p-3 text-sm text-green-900">
            <p className="font-semibold">Kết quả đầu ra</p>
            <p className="whitespace-pre-line">{t.result}</p>
          </div>
        )}
        {files("Sản phẩm đã nộp", t.result_files)}
        {t.last_comment && t.status === "changes" && <p className="rounded-lg bg-amber-50 p-3 text-sm whitespace-pre-line text-amber-900">Cần chỉnh sửa: {t.last_comment}</p>}
        <ActionBar actions={taskBar(t.actions)} run={transitionTask.bind(null, t.id)} />
        {t.can.edit && <UploadButton url={`/api/tasks/${t.id}/files`} label="Thêm tài liệu cho người thực hiện" />}
      </section>

      {t.can.edit && project && (
        <details className={box}>
          <summary className="cursor-pointer font-semibold">Sửa nhiệm vụ / giao lại</summary>
          <div className="mt-4">
            <TaskForm projectId={t.project.id} task={t} team={project.team} />
          </div>
        </details>
      )}

      <section className={box}>
        <h2 className="font-semibold">Nhật ký</h2>
        <ol className="mt-3 space-y-3 text-sm">
          {t.updates.map((u) => (
            <li key={u.id} className="border-l-2 border-line pl-3">
              <p className="font-medium">
                {LOG[u.action] ?? TASK_ACTION_LABELS[u.action as TaskAction]?.vi ?? u.action}
                {u.progress !== null && <span className="font-normal text-coal-500"> · {u.progress}%</span>}
              </p>
              {u.note && <p className="whitespace-pre-line text-coal-700">{u.note}</p>}
              <p className="text-xs text-coal-500">
                {u.by} · {fmtTime(u.at)}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
