"use client";

import { useActionState } from "react";
import { announceClub } from "@/app/(quan-tri)/admin/cau-lac-bo/actions";
import { Button } from "@/quan-tri/components/ui/button";

/** Gửi thông báo (lịch sinh hoạt, tin của CLB) cho mọi thành viên đang hoạt động — trong hệ thống và qua email */
export function ClubAnnounce({ id, members }: { id: string; members: number }) {
  const [state, action, pending] = useActionState(announceClub.bind(null, id), null);
  return (
    <form action={action} key={state?.ok ? state.text : "form"} className="space-y-3">
      <label className="block space-y-1 text-sm font-medium">
        Tiêu đề
        <input name="title" required maxLength={150} placeholder="vd Lịch sinh hoạt tuần này" className="field" />
      </label>
      <label className="block space-y-1 text-sm font-medium">
        Nội dung
        <textarea name="body" required rows={4} maxLength={3000} className="field" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={pending || members === 0}>
          Gửi cho {members} thành viên
        </Button>
        {state && <p className={state.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{state.text}</p>}
      </div>
    </form>
  );
}
