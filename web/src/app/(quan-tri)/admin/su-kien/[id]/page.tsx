import Link from "next/link";
import { ChevronLeft, Download, Pencil, QrCode, Star } from "lucide-react";
import { EVENT_ACTION_LABELS, EVENT_AUDIENCE_LABELS, EVENT_LABELS, EVENT_TYPE_LABELS, REGISTRATION_LABELS, type EventAction } from "@clb/shared/domain/event";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";
import { eventBar, eventTone, type EventDetail, type EventOptions } from "@/quan-tri/lib/data/events";
import { fmtTime } from "@/quan-tri/lib/data/projects";
import { ActionBar, UploadButton, type BarAction } from "@/quan-tri/components/admin/action-bar";
import { EventForm } from "@/quan-tri/components/admin/event-form";
import { decideRegistration, transitionEvent } from "../actions";

const box = "rounded-xl border border-line bg-white p-5";
const linkBtn = "inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold hover:border-coal-300";

/** Quản lý 1 sự kiện (UI20): duyệt, đăng ký, điểm danh, khảo sát, xuất Excel. "moi" = form tạo */
export default async function EventPage({ params, searchParams }: PageProps<"/admin/su-kien/[id]">) {
  const { id } = await params;
  if (id === "moi") {
    const sp = await searchParams;
    const club = typeof sp.clb === "string" ? sp.clb : "";
    const first = await apiPage<EventOptions>("/api/events/options", { query: { club } });
    const chosen = club || (first.clubs.length === 1 ? first.clubs[0].id : "");
    const options = chosen && !club ? await apiPage<EventOptions>("/api/events/options", { query: { club: chosen } }) : first;
    return (
      <main className="space-y-6">
        <div>
          <Link href="/admin/su-kien" className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
            <ChevronLeft className="size-4" /> Sự kiện
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">Tạo sự kiện</h1>
          <p className="mt-1 text-sm text-coal-500">Lưu thành bản nháp trước, rồi bấm “Gửi duyệt”. Sự kiện hiện trên trang web sau khi Ban điều hành duyệt.</p>
        </div>
        <EventForm event={null} options={options} club={chosen} />
      </main>
    );
  }

  const ev = await apiPage<EventDetail>(`/api/events/${encodeURIComponent(id)}`);
  const active = ev.registrations.filter((r) => r.status === "pending" || r.status === "confirmed");
  const present = active.filter((r) => r.attended_at).length;
  const canCheckin = ev.status === "ongoing" || ev.status === "ended";
  const regActions = (r: EventDetail["registrations"][number]): BarAction[] => [
    ...(r.status === "pending" ? [{ action: "confirm", label: "Duyệt", variant: "primary" as const }] : []),
    ...(r.status === "confirmed" && canCheckin ? [r.attended_at ? { action: "absent", label: "Bỏ điểm danh" } : { action: "attend", label: "Có mặt", variant: "primary" as const }] : []),
    ...((r.status === "pending" || (r.status === "confirmed" && ev.status === "approved")) && !r.attended_at ? [{ action: "reject", label: "Từ chối", variant: "danger" as const, comment: "Lý do (người đăng ký đọc được)" }] : []),
  ];
  const rows: [string, string][] = [
    ["CLB tổ chức", ev.club.name], ["Người phụ trách", ev.owner?.name ?? ""], ["Loại", EVENT_TYPE_LABELS[ev.type].vi], ["Bắt đầu", fmtTime(ev.starts_at)], ["Kết thúc", fmtTime(ev.ends_at)],
    ["Hạn đăng ký", ev.register_deadline ? fmtTime(ev.register_deadline) : "Tới lúc bắt đầu"], [ev.format === "online" ? "Phòng họp" : "Địa điểm", ev.format === "online" ? ev.meeting_url || "Chưa có đường dẫn" : ev.location],
    ["Sức chứa", ev.capacity ? String(ev.capacity) : "Không giới hạn"], ["Đối tượng", EVENT_AUDIENCE_LABELS[ev.audience].vi], ["Đăng ký", ev.registration_open ? "Đang mở" : "Đang đóng"], ["Dự án", ev.project?.name ?? ""],
  ];

  return (
    <main className="space-y-6">
      <div>
        <Link href="/admin/su-kien" className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> Sự kiện
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{ev.name.vi}</h1>
          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", eventTone[ev.status])}>{EVENT_LABELS[ev.status].vi}</span>
        </div>
        <p className="mt-1 text-sm text-coal-500">
          {ev.event_code} {ev.name.en && `· ${ev.name.en}`}
        </p>
      </div>

      <section className={cn(box, "space-y-3")}>
        {ev.last_comment && (ev.status === "draft" || ev.status === "cancelled") && <p className="rounded-lg bg-amber-50 p-3 text-sm whitespace-pre-line text-amber-900">{ev.last_comment}</p>}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <ActionBar actions={eventBar(ev.actions)} run={transitionEvent.bind(null, ev.id)} />
          <div className="flex flex-wrap gap-2">
            {ev.checkin_path && (
              <Link href={`/admin/su-kien/${ev.id}/ma-qr`} target="_blank" className={cn(linkBtn, "bg-coal-900 text-white hover:bg-coal-700")}>
                <QrCode className="size-3.5" /> Mở mã QR điểm danh
              </Link>
            )}
            {ev.can.edit && (
              <Link href={`/admin/su-kien/${ev.id}/sua`} className={linkBtn}>
                <Pencil className="size-3.5" /> Sửa
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className={cn(box, "space-y-4")}>
          {ev.banner ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ev.banner} alt="" className="aspect-[16/7] w-full rounded-lg object-cover" />
          ) : (
            <p className="rounded-lg bg-coal-100/60 p-4 text-sm text-coal-500">Chưa có ảnh banner.</p>
          )}
          {ev.can.edit && <UploadButton url={`/api/events/${ev.id}/banner`} accept="image/jpeg,image/png,image/webp" label={ev.banner ? "Đổi ảnh banner" : "Tải ảnh banner"} hint="JPG, PNG, WEBP — tối đa 10 MB" />}
          <p className="text-sm whitespace-pre-line text-coal-700">{ev.content.vi}</p>
          {ev.summary && (
            <p className="rounded-lg bg-green-50 p-3 text-sm whitespace-pre-line text-green-900">
              <span className="font-semibold">Tổng kết: </span>
              {ev.summary}
            </p>
          )}
        </section>
        <section className={box}>
          <dl className="space-y-2 text-sm">
            {rows.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="shrink-0 text-coal-500">{k}</dt>
                <dd className="min-w-0 text-right font-medium break-words text-coal-900">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className={cn(box, "space-y-3")}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">
            Đăng ký ({active.length}
            {ev.capacity > 0 && `/${ev.capacity}`}) {canCheckin && <span className="text-sm font-normal text-coal-500">· {present} có mặt</span>}
          </h2>
          {ev.registrations.length > 0 && (
            <a href={`/admin/su-kien/${ev.id}/xuat`} className={linkBtn}>
              <Download className="size-3.5" /> Xuất Excel
            </a>
          )}
        </div>
        {ev.registrations.length === 0 ? (
          <p className="text-sm text-coal-500">Chưa có ai đăng ký.</p>
        ) : (
          <ul className="divide-y divide-line">
            {ev.registrations.map((r) => (
              <li key={r.id} className="grid gap-2 py-3 text-sm md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.2fr)] md:items-start">
                <div className="min-w-0">
                  <p className="font-medium">{r.name}</p>
                  <p className="truncate text-coal-500">{r.guest ? `Khách · ${r.email}${r.phone ? ` · ${r.phone}` : ""}` : r.code}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", eventTone[r.status])}>{REGISTRATION_LABELS[r.status].vi}</span>
                  {r.attended_at && (
                    <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                      Có mặt {fmtTime(r.attended_at)} {r.checkin_method === "qr" ? "(QR)" : "(tay)"}
                    </span>
                  )}
                </div>
                <ActionBar actions={regActions(r)} run={decideRegistration.bind(null, ev.id, r.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {ev.survey.count > 0 && (
        <section className={cn(box, "space-y-3")}>
          <h2 className="flex items-center gap-2 font-semibold">
            Khảo sát sau sự kiện
            <span className="inline-flex items-center gap-1 text-sm font-normal text-coal-500">
              <Star className="size-4 fill-brand-500 text-brand-500" aria-hidden /> {ev.survey.average}/5 từ {ev.survey.count} người
            </span>
          </h2>
          <ul className="space-y-2 text-sm">
            {ev.survey.comments.map((c, i) => (
              <li key={i} className="rounded-lg bg-coal-100/50 p-3">
                <span className="font-semibold">{c.rating}/5</span> — {c.comment}
              </li>
            ))}
          </ul>
        </section>
      )}

      {ev.history.length > 0 && (
        <section className={box}>
          <h2 className="font-semibold">Lịch sử</h2>
          <ol className="mt-3 space-y-3 text-sm">
            {ev.history.map((h) => (
              <li key={h.id} className="border-l-2 border-line pl-3">
                <p className="font-medium">{EVENT_ACTION_LABELS[h.action as EventAction]?.vi ?? h.action}</p>
                {h.comment && <p className="whitespace-pre-line text-coal-700">{h.comment}</p>}
                <p className="text-xs text-coal-500">
                  {h.actor} · {fmtTime(h.at)}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
