"use client";

import { useActionState, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { EVENT_AUDIENCE_LABELS, EVENT_AUDIENCES, EVENT_TYPE_LABELS, EVENT_TYPES } from "@clb/shared/domain/event";
import { saveEvent } from "@/app/(quan-tri)/admin/su-kien/actions";
import { Button } from "@/quan-tri/components/ui/button";
import type { EventDetail, EventOptions } from "@/quan-tri/lib/data/events";

const L = ({ label, hint, children, wide }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean }) => (
  <label className={`block space-y-1 text-sm font-medium ${wide ? "sm:col-span-2" : ""}`}>
    {label}
    {children}
    {hint && <span className="block text-xs font-normal text-coal-500">{hint}</span>}
  </label>
);

/** Form tạo / sửa sự kiện (SRS 3.5). Giờ nhập theo giờ Việt Nam */
export function EventForm({ event: ev, options, club }: { event: EventDetail | null; options: EventOptions; club: string }) {
  const router = useRouter();
  const path = usePathname();
  const [state, action, pending] = useActionState(saveEvent.bind(null, ev?.id ?? ""), null);
  const [format, setFormat] = useState<string>(ev?.format ?? "offline");
  return (
    <form action={action} className="space-y-6 rounded-xl border border-line bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <L label="Tên sự kiện (tiếng Việt)">
          <input name="name_vi" required maxLength={200} defaultValue={ev?.name.vi} className="field" />
        </L>
        <L label="Tên tiếng Anh">
          <input name="name_en" maxLength={200} defaultValue={ev?.name.en} className="field" />
        </L>
        <L label="CLB tổ chức">
          {ev && <input type="hidden" name="club_id" value={ev.club.id} />}
          <select name={ev ? undefined : "club_id"} required value={ev?.club.id ?? club} disabled={!!ev} onChange={(e) => router.replace(`${path}?clb=${e.target.value}`)} className="field disabled:bg-coal-100">
            <option value="">Chọn câu lạc bộ</option>
            {(ev ? [ev.club] : options.clubs).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </L>
        <L label="Người phụ trách" hint={options.people.length ? "Người này quản lý đăng ký và điểm danh" : "Chọn CLB tổ chức trước"}>
          <select name="owner_id" required defaultValue={ev?.owner?.id ?? ""} className="field">
            <option value="">Chọn người</option>
            {options.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.code && `(${p.code})`}
              </option>
            ))}
          </select>
        </L>
        <L label="Loại sự kiện">
          <select name="type" defaultValue={ev?.type ?? "workshop"} className="field">
            {EVENT_TYPES.map((x) => (
              <option key={x} value={x}>
                {EVENT_TYPE_LABELS[x].vi}
              </option>
            ))}
          </select>
        </L>
        <L label="Thuộc dự án" hint="Không bắt buộc">
          <select name="project_id" defaultValue={ev?.project?.id ?? ""} className="field">
            <option value="">Không thuộc dự án nào</option>
            {(ev?.project && !options.projects.some((p) => p.id === ev.project!.id) ? [ev.project, ...options.projects] : options.projects).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </L>
        <L label="Bắt đầu">
          <input type="datetime-local" name="starts_at" required defaultValue={ev?.form.starts_at} className="field" />
        </L>
        <L label="Kết thúc">
          <input type="datetime-local" name="ends_at" required defaultValue={ev?.form.ends_at} className="field" />
        </L>
        <L label="Hạn đăng ký" hint="Để trống: tới lúc sự kiện bắt đầu">
          <input type="datetime-local" name="register_deadline" defaultValue={ev?.form.register_deadline} className="field" />
        </L>
        <L label="Sức chứa tối đa" hint="0 = không giới hạn">
          <input type="number" name="capacity" min={0} max={100000} defaultValue={ev?.capacity ?? 0} className="field" />
        </L>
        <L label="Hình thức">
          <select name="format" value={format} onChange={(e) => setFormat(e.target.value)} className="field">
            <option value="offline">Trực tiếp</option>
            <option value="online">Trực tuyến</option>
          </select>
        </L>
        {format === "online" ? (
          <L label="Đường dẫn phòng họp" hint="Chỉ người đã được xác nhận mới thấy">
            <input type="url" name="meeting_url" defaultValue={ev?.meeting_url} className="field" />
          </L>
        ) : (
          <L label="Địa điểm">
            <input name="location" required maxLength={300} defaultValue={ev?.location} className="field" />
          </L>
        )}
        <L label="Đối tượng" hint="Công chúng: khách không cần tài khoản cũng đăng ký được">
          <select name="audience" defaultValue={ev?.audience ?? "members"} className="field">
            {EVENT_AUDIENCES.map((a) => (
              <option key={a} value={a}>
                {EVENT_AUDIENCE_LABELS[a].vi}
              </option>
            ))}
          </select>
        </L>
        <div className="space-y-2 self-center text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="registration_open" defaultChecked={ev?.registration_open ?? true} /> Đang mở đăng ký
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="needs_approval" defaultChecked={ev?.needs_approval} /> Ban tổ chức duyệt từng đăng ký
          </label>
        </div>
        <L label="Nội dung (tiếng Việt)" wide>
          <textarea name="content_vi" required rows={6} maxLength={20000} defaultValue={ev?.content.vi} className="field" />
        </L>
        <L label="Nội dung (tiếng Anh)" wide>
          <textarea name="content_en" rows={4} maxLength={20000} defaultValue={ev?.content.en} className="field" />
        </L>
      </div>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Đang lưu…" : ev ? "Lưu thay đổi" : "Lưu bản nháp"}
      </Button>
    </form>
  );
}
