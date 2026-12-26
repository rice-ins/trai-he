"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/quan-tri/components/ui/button";
import { setPassword } from "./actions";

/** Link trong email có dạng /dat-mat-khau?token=… — đặt mật khẩu mới rồi vào trang quản trị */
export function SetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPw] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Mật khẩu tối thiểu 8 ký tự");
    setBusy(true);
    const r = await setPassword(token, password);
    setBusy(false);
    if (!r.ok) return setError(r.text);
    router.replace("/admin");
    router.refresh();
  }

  if (!token) return <p className="mt-4 text-sm text-red-600">Link không hợp lệ. Vào trang đăng nhập, bấm “Quên mật khẩu?” để nhận link mới.</p>;
  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <input className="field" type="password" autoComplete="new-password" placeholder="Mật khẩu mới (≥ 8 ký tự)" value={password} onChange={(e) => setPw(e.target.value)} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={busy} className="w-full">Lưu mật khẩu</Button>
    </form>
  );
}
