"use client";

import { useActionState } from "react";
import { inviteMember } from "@/app/(quan-tri)/admin/[site]/thanh-vien/actions";
import { Button } from "@/quan-tri/components/ui/button";

/** Form mời thành viên bằng email */
export function InviteForm({ site }: { site: string }) {
  const [state, action, pending] = useActionState(inviteMember.bind(null, site), null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2 rounded-xl border border-line p-4">
      <label className="min-w-56 flex-1 space-y-1">
        <span className="text-sm font-medium">Email người được mời</span>
        <input name="email" type="email" required className="field" placeholder="ten@vi-du.vn" />
      </label>
      <select name="role" className="field w-auto">
        <option value="editor">Biên tập (sửa nội dung)</option>
        <option value="owner">Owner (thêm quản lý thành viên, cài đặt)</option>
      </select>
      <Button disabled={pending}>Mời</Button>
      {state && <p className={`w-full text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.text}</p>}
    </form>
  );
}
