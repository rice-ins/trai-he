"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PRIORITY_LABELS, TASK_LABELS } from "@clb/shared/domain/project";
import { t as pick } from "@clb/shared/domain/roles";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { MyTaskDetail } from "@/lib/account/types";
import { cn } from "@/lib/utils/cn";
import { taskAction, updateTaskProgress } from "@/app/(site)/[locale]/account-actions";
import { day } from "@/components/projects/project-card";

const tone: Record<string, string> = { todo: "bg-sand text-coal-800", doing: "bg-gold-100 text-gold-700", review: "bg-coal-100 text-coal-800", changes: "bg-amber-100 text-amber-800", done: "bg-green-100 text-green-800", cancelled: "bg-sand text-muted", overdue: "bg-red-50 text-red-700" };
export function TaskBadge({ status, locale }: { status: keyof typeof TASK_LABELS; locale: Locale }) {
  return <span className={cn("inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap", tone[status])}>{TASK_LABELS[status][locale]}</span>;
}

const field = "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-coal-900 focus:border-gold-500 focus:outline-none";
const btn = "inline-flex h-10 items-center rounded-full bg-coal-900 px-5 text-sm font-semibold text-white hover:bg-coal-800 disabled:opacity-50";

/** 1 nhiệm vụ của tôi: mô tả, cập nhật tiến độ, tải tệp và gửi sản phẩm. Nút chỉ hiện khi API cho phép ở trạng thái hiện tại */
export function TaskCard({ task, locale, t }: { task: MyTaskDetail; locale: Locale; t: Dictionary["account"]["work"] }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState(task.progress);
  const [result, setResult] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const canSubmit = task.actions.includes("submit");

  const run = (fn: () => Promise<{ ok: boolean }>) =>
    start(async () => {
      const r = await fn();
      setMsg({ ok: r.ok, text: r.ok ? t.saved : t.failed });
      if (r.ok) {
        setNote("");
        setResult("");
        router.refresh();
      }
    });
  const upload = (file: File | undefined) => {
    if (!file) return;
    start(async () => {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/tasks/${task.id}/files`, { method: "POST", body });
      setMsg({ ok: res.ok, text: res.ok ? t.saved : t.uploadFail });
      if (res.ok) router.refresh();
    });
  };
  const files = (title: string, list: MyTaskDetail["attachments"]) =>
    list.length > 0 && (
      <div className="mt-4 text-sm">
        <p className="font-semibold text-coal-900">{title}</p>
        <ul className="mt-1 space-y-1">
          {list.map((f) => (
            <li key={f.file_id}>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-coal-800 underline">
                {f.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <li className="rounded-card border border-line bg-white p-6 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-coal-900">{task.title}</h2>
          <p className="mt-1 text-sm text-muted">
            {task.project ? pick(task.project.name, locale) : ""} · {t.due} {day(task.due_date, locale)} · {PRIORITY_LABELS[task.priority as keyof typeof PRIORITY_LABELS]?.[locale]}
            {task.assigner && ` · ${t.assignedBy}: ${task.assigner.name}`}
          </p>
        </div>
        <TaskBadge status={task.display_status} locale={locale} />
      </div>
      {task.description && <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-coal-700">{task.description}</p>}
      {files(t.documents, task.attachments)}
      {task.status === "changes" && task.last_comment && (
        <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm">
          <p className="font-semibold text-amber-900">{t.reviewNote}</p>
          <p className="mt-1 whitespace-pre-line text-amber-900">{task.last_comment}</p>
        </div>
      )}
      {task.result && (
        <div className="mt-4 rounded-xl bg-sand p-4 text-sm">
          <p className="font-semibold text-coal-900">{t.submitted}</p>
          <p className="mt-1 whitespace-pre-line text-coal-700">{task.result}</p>
        </div>
      )}
      {files(t.files, task.result_files)}

      {(task.can.update || canSubmit) && (
        <div className="mt-5 grid gap-5 border-t border-line pt-5 md:grid-cols-2">
          {task.can.update && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!note.trim()) return setMsg({ ok: false, text: t.needNote });
                run(() => updateTaskProgress(task.id, note, progress));
              }}
            >
              <p className="font-semibold text-coal-900">{t.progressTitle}</p>
              <label className="mt-2 block text-sm text-coal-800">
                {t.progressNote}
                <textarea rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} className={field} />
              </label>
              <label className="mt-2 block text-sm text-coal-800">
                {t.progressPercent}: <span className="font-semibold">{progress}%</span>
                <input type="range" min={0} max={100} step={5} value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="mt-1 block w-full accent-gold-500" />
              </label>
              <button disabled={pending} className={cn(btn, "mt-3 bg-white text-coal-900 ring-1 ring-line hover:bg-sand")}>
                {t.saveProgress}
              </button>
            </form>
          )}
          {canSubmit && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!result.trim()) return setMsg({ ok: false, text: t.needNote });
                run(() => taskAction(task.id, "submit", result));
              }}
            >
              <p className="font-semibold text-coal-900">{t.submitTitle}</p>
              <label className="mt-2 block text-sm text-coal-800">
                {t.result}
                <textarea rows={3} maxLength={5000} value={result} onChange={(e) => setResult(e.target.value)} className={field} />
              </label>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="inline-flex h-10 cursor-pointer items-center rounded-full px-4 text-sm font-semibold text-coal-900 ring-1 ring-line hover:bg-sand">
                  {pending ? t.uploading : t.upload}
                  <input type="file" className="sr-only" disabled={pending} onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
                </label>
                <button disabled={pending} className={btn}>
                  {t.submitTitle}
                </button>
              </div>
              <p className="mt-2 text-xs text-muted">{t.uploadHint}</p>
            </form>
          )}
        </div>
      )}
      {msg && <p role="status" className={cn("mt-3 text-sm", msg.ok ? "text-green-700" : "text-red-600")}>{msg.text}</p>}
    </li>
  );
}
