import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { api } from "@/quan-tri/lib/api";
import { getMe } from "@/lib/account/session";
import type { MyTask, MyTaskDetail } from "@/lib/account/types";
import { TaskCard } from "@/components/account/task-card";

/** Nhiệm vụ của tôi: cập nhật tiến độ, gửi sản phẩm. ?tat-ca=1 để xem cả nhiệm vụ đã xong */
export default async function MyTasksPage({ params, searchParams }: PageProps<"/[locale]/tai-khoan/nhiem-vu">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).account;
  if (!(await getMe(locale))) return null;
  const all = (await searchParams)["tat-ca"] === "1";
  const rows = await api<MyTask[]>("/api/me/tasks", { query: { all: all ? "1" : "" } });
  // chi tiết (mô tả, tệp có link ký, thao tác được phép) lấy riêng từng nhiệm vụ
  const tasks = await Promise.all(rows.slice(0, 50).map((r) => api<MyTaskDetail>(`/api/tasks/${r.id}`)));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-coal-900">{t.area.tasks}</h1>
        <Link href={all ? `/${locale}/tai-khoan/nhiem-vu` : `/${locale}/tai-khoan/nhiem-vu?tat-ca=1`} className="text-sm font-semibold text-coal-900 hover:underline">
          {all ? t.work.showOpen : t.work.showAll}
        </Link>
      </div>
      {tasks.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-white p-6 text-muted">{t.work.noTasks}</p>
      ) : (
        <ul className="space-y-4">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} locale={locale} t={t.work} />
          ))}
        </ul>
      )}
    </div>
  );
}
