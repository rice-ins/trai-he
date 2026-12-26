import Link from "next/link";
import { ChevronLeft, Paperclip, Pencil } from "lucide-react";
import { PROJECT_ACTION_LABELS, PROJECT_KIND_LABELS, PROJECT_LABELS, PRIORITY_LABELS, RIVA_LABELS, TASK_LABELS, VISIBILITY_LABELS, type ProjectAction } from "@clb/shared/domain/project";
import { apiMaybe, apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { fmtDay, fmtTime, projectBar, projectTone, taskTone, type Person, type ProjectDetail, type ProjectOptions } from "@/quan-tri/lib/data/projects";
import { ActionBar, MiniAction, UploadButton } from "@/quan-tri/components/admin/action-bar";
import { ProjectForm, TaskForm } from "@/quan-tri/components/admin/project-form";
import { AddTeamMember } from "@/quan-tri/components/admin/team-manager";
import { removeProjectFile, removeProjectMember, rivaNote, transitionProject } from "../actions";

const box = "rounded-xl border border-line bg-white p-5";
const HISTORY_LABELS: Record<string, string> = { create: "Tạo đề xuất", riva_note: "RIVA ghi nhận xét" };

/** Chi tiết dự án / kế hoạch (UI18, UI19): nội dung, xem xét, nhóm, nhiệm vụ, lịch sử. "moi" = form tạo đề xuất */
export default async function ProjectPage({ params, searchParams }: PageProps<"/admin/du-an/[id]">) {
  const { id } = await params;
  if (id === "moi") {
    const sp = await searchParams;
    const club = typeof sp.clb === "string" ? sp.clb : "";
    const options = await apiPage<ProjectOptions>("/api/projects/options", { query: { club } });
    const chosen = club || (options.clubs.length === 1 ? options.clubs[0].id : "");
    // chỉ phụ trách 1 CLB → chọn sẵn và tải luôn danh sách người
    const ready = chosen && !club ? await apiPage<ProjectOptions>("/api/projects/options", { query: { club: chosen } }) : options;
    return (
      <main className="space-y-6">
        <div>
          <Link href="/admin/du-an" className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
            <ChevronLeft className="size-4" /> Dự án & kế hoạch
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">Tạo đề xuất</h1>
          <p className="mt-1 text-sm text-coal-500">Lưu thành bản nháp trước. Khi nội dung đã đủ, bấm “Gửi Ban điều hành xem xét” ở trang chi tiết.</p>
        </div>
        <ProjectForm project={null} options={ready} club={chosen} kind={typeof sp.loai === "string" ? sp.loai : "project"} />
      </main>
    );
  }

  const p = await apiPage<ProjectDetail>(`/api/projects/${encodeURIComponent(id)}`);
  const candidates = p.can.manage_team ? ((await apiMaybe<(Person & { in_team: boolean })[]>(`/api/projects/${p.id}/candidates`)) ?? []) : [];
  const kind = PROJECT_KIND_LABELS[p.kind].vi;
  const rows: [string, string][] = [
    ["CLB chủ trì", p.club.name], ["CLB phối hợp", p.partner_clubs.map((c) => c.name).join(", ")], ["Trưởng dự án", p.lead?.name ?? ""], ["Cố vấn", p.advisor?.name ?? ""],
    ["Thời gian", `${fmtDay(p.start_date)} – ${fmtDay(p.end_date)}`], ["Ngân sách dự kiến", p.budget], ["Mức độ hiển thị", VISIBILITY_LABELS[p.visibility as "internal" | "public"]?.vi ?? ""],
    ["RIVA xem xét", p.needs_riva_review ? RIVA_LABELS[p.riva_status === "none" ? "pending" : p.riva_status].vi : "Không cần"],
  ];
  const long: [string, string][] = [["Mục tiêu", p.goals], ["Nội dung", p.content], ["Chỉ tiêu đầu ra", p.outputs], ["Đối tượng hưởng lợi", p.beneficiaries]];

  return (
    <main className="space-y-6">
      <div>
        <Link href="/admin/du-an" className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> Dự án & kế hoạch
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{p.name.vi}</h1>
          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", projectTone[p.status])}>{PROJECT_LABELS[p.status].vi}</span>
          {p.overdue && <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">Quá hạn</span>}
        </div>
        <p className="mt-1 text-sm text-coal-500">
          {kind} · {p.project_code} {p.name.en && `· ${p.name.en}`}
        </p>
      </div>

      <section className={cn(box, "space-y-3")}>
        {p.last_comment && ["revision", "rejected", "cancelled", "running"].includes(p.status) && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm whitespace-pre-line text-amber-900">
            <span className="font-semibold">Lời nhắn của người xem xét: </span>
            {p.last_comment}
          </p>
        )}
        {p.riva_comment && (
          <p className="rounded-lg bg-sky-50 p-3 text-sm whitespace-pre-line text-sky-900">
            <span className="font-semibold">Nhận xét của RIVA: </span>
            {p.riva_comment}
          </p>
        )}
        {p.result && (
          <p className="rounded-lg bg-green-50 p-3 text-sm whitespace-pre-line text-green-900">
            <span className="font-semibold">Báo cáo kết quả: </span>
            {p.result}
          </p>
        )}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <ActionBar actions={projectBar(p.actions)} run={transitionProject.bind(null, p.id)} />
          {p.can.edit && (
            <Link href={`/admin/du-an/${p.id}/sua`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold hover:border-coal-300">
              <Pencil className="size-3.5" /> Sửa nội dung
            </Link>
          )}
        </div>
        {p.actions.length === 0 && !p.can.edit && <p className="text-sm text-coal-500">Hiện không có thao tác nào dành cho bạn ở bước này.</p>}
        {p.can.riva_note && (
          <ActionBar actions={[{ action: "note", label: "Ghi nhận xét / đánh giá chất lượng", comment: "Nhận xét, đánh giá của RIVA (CLB và Ban điều hành đọc được)" }]} run={rivaNote.bind(null, p.id)} />
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className={cn(box, "space-y-4")}>
          {long.filter(([, v]) => v).map(([k, v]) => (
            <div key={k}>
              <h2 className="text-sm font-semibold text-coal-900">{k}</h2>
              <p className="mt-1 text-sm whitespace-pre-line text-coal-700">{v}</p>
            </div>
          ))}
        </section>
        <section className={box}>
          <dl className="space-y-2 text-sm">
            {rows.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="shrink-0 text-coal-500">{k}</dt>
                <dd className="text-right font-medium text-coal-900">{v}</dd>
              </div>
            ))}
          </dl>
          {(p.can.manage_team || p.cover) && (
            <div className="mt-5 space-y-2">
              <h2 className="text-sm font-semibold">Ảnh bìa trên trang web</h2>
              {p.cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.cover} alt="" className="aspect-video w-full rounded-lg object-cover" />
              )}
              {p.can.manage_team && <UploadButton url={`/api/projects/${p.id}/cover`} accept="image/jpeg,image/png,image/webp" label={p.cover ? "Đổi ảnh bìa" : "Tải ảnh bìa"} hint="JPG, PNG, WEBP — tối đa 10 MB" />}
            </div>
          )}
          <h2 className="mt-5 flex items-center gap-1.5 text-sm font-semibold">
            <Paperclip className="size-4" aria-hidden /> Tệp đính kèm
          </h2>
          <ul className="mt-2 space-y-1.5 text-sm">
            {p.attachments.length === 0 && <li className="text-coal-500">Chưa có tệp.</li>}
            {p.attachments.map((a) => (
              <li key={a.file_id} className="flex items-center justify-between gap-3">
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate font-medium underline">
                  {a.name}
                </a>
                {p.can.manage_team && <MiniAction label="Xoá" confirm="Xoá tệp này?" run={removeProjectFile.bind(null, p.id, a.file_id)} />}
              </li>
            ))}
          </ul>
          {p.can.manage_team && (
            <div className="mt-3">
              <UploadButton url={`/api/projects/${p.id}/files`} />
            </div>
          )}
        </section>
      </div>

      <section className={cn(box, "space-y-3")}>
        <h2 className="font-semibold">Thành viên dự án ({p.team.length})</h2>
        <ul className="flex flex-wrap gap-2 text-sm">
          {p.team.map((m) => (
            <li key={m.id} className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1">
              <span className="font-medium">{m.name}</span>
              {m.role === "lead" ? <span className="text-xs text-brand-600">Trưởng dự án</span> : p.can.manage_team && <MiniAction label="Gỡ" confirm={`Gỡ ${m.name} khỏi dự án?`} run={removeProjectMember.bind(null, p.id, m.id)} />}
            </li>
          ))}
        </ul>
        {p.can.manage_team && <AddTeamMember projectId={p.id} candidates={candidates.filter((c) => !c.in_team)} />}
      </section>

      <section className={cn(box, "space-y-3")}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">
            Nhiệm vụ ({p.tasks.length}) {p.tasks.length > 0 && <span className="text-sm font-normal text-coal-500">· hoàn thành {p.progress}%</span>}
          </h2>
        </div>
        {p.tasks.length === 0 ? (
          <p className="text-sm text-coal-500">{p.can.add_task ? "Chưa có nhiệm vụ nào." : "Nhiệm vụ được giao sau khi dự án được phê duyệt."}</p>
        ) : (
          <ul className="divide-y divide-line">
            {p.tasks.map((t) => (
              <li key={t.id} className="relative grid gap-1 py-2.5 text-sm hover:bg-coal-100/40 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] md:items-center">
                <Link href={`/admin/nhiem-vu/${t.id}`} className="min-w-0 truncate font-medium after:absolute after:inset-0">
                  {t.title}
                  {t.priority === "high" && <span className="ml-2 text-xs font-semibold text-red-700">{PRIORITY_LABELS.high.vi}</span>}
                </Link>
                <span className="text-coal-500">
                  {t.assignee?.name} · hạn {fmtDay(t.due_date)}
                </span>
                <span className={cn("justify-self-start rounded-full px-2.5 py-0.5 text-xs font-semibold md:justify-self-end", taskTone[t.display_status])}>{TASK_LABELS[t.display_status].vi}</span>
              </li>
            ))}
          </ul>
        )}
        {p.can.add_task && (
          <details className="rounded-lg bg-coal-100/50 p-3">
            <summary className="cursor-pointer text-sm font-semibold">Giao nhiệm vụ mới</summary>
            <div className="mt-3">
              <TaskForm projectId={p.id} team={p.team} />
            </div>
          </details>
        )}
      </section>

      <section className={box}>
        <h2 className="font-semibold">Lịch sử xem xét</h2>
        <ol className="mt-3 space-y-3 text-sm">
          {p.history.map((h) => (
            <li key={h.id} className="border-l-2 border-line pl-3">
              <p>
                <span className="font-medium">{HISTORY_LABELS[h.action] ?? PROJECT_ACTION_LABELS[h.action as ProjectAction]?.vi ?? h.action}</span>
                {h.new_status !== h.previous_status && <span className="text-coal-500"> → {PROJECT_LABELS[h.new_status as keyof typeof PROJECT_LABELS]?.vi}</span>}
              </p>
              {h.comment && <p className="whitespace-pre-line text-coal-700">{h.comment}</p>}
              <p className="text-xs text-coal-500">
                {h.actor} · {fmtTime(h.at)}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
