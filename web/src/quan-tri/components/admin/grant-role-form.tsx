"use client";

import { useActionState, useState } from "react";
import { grantRole } from "@/app/(quan-tri)/admin/phan-quyen/actions";
import { Button } from "@/quan-tri/components/ui/button";

type Grantable = { role: string; label: string; scope: string };

/** Cấp vai trò cho 1 email. Vai trò theo CLB thì phải chọn CLB */
export function GrantRoleForm({ grantable, clubs }: { grantable: Grantable[]; clubs: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(grantRole, null);
  const [role, setRole] = useState(grantable[0]?.role ?? "");
  const needsClub = grantable.find((g) => g.role === role)?.scope === "club";
  return (
    <form action={action} className="space-y-3 rounded-xl border border-line bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr_auto] sm:items-end">
        <label className="block space-y-1 text-sm font-medium">
          Email
          <input name="email" type="email" required placeholder="ten@vi-du.vn" className="field" />
        </label>
        <label className="block space-y-1 text-sm font-medium">
          Vai trò
          <select name="role" value={role} onChange={(e) => setRole(e.target.value)} className="field">
            {grantable.map((g) => (
              <option key={g.role} value={g.role}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm font-medium">
          Câu lạc bộ
          <select name="club_id" required={needsClub} disabled={!needsClub} className="field disabled:bg-coal-100" defaultValue="">
            <option value="">{needsClub ? "Chọn CLB" : "Toàn hệ thống"}</option>
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" disabled={pending}>
          Cấp vai trò
        </Button>
      </div>
      {state && <p className={state.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{state.text}</p>}
      <p className="text-xs text-coal-500">Email chưa có tài khoản sẽ nhận thư mời đặt mật khẩu.</p>
    </form>
  );
}
