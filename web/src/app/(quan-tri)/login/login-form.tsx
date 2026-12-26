"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/quan-tri/components/ui/button";
import { forgotPassword, login } from "./actions";

/** Form đăng nhập + gửi link đặt lại mật khẩu */
export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await login(email, password);
    setBusy(false);
    if (!r.ok) return setMsg(r);
    router.replace(next);
    router.refresh();
  }

  async function forgot() {
    if (!email) return setMsg({ ok: false, text: "Nhập email trước rồi bấm lại" });
    setBusy(true);
    setMsg(await forgotPassword(email));
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-3">
      <input className="field" type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="field" type="password" required autoComplete="current-password" placeholder="Mật khẩu" value={password} onChange={(e) => setPassword(e.target.value)} />
      {msg && <p className={msg.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{msg.text}</p>}
      <Button type="submit" disabled={busy} className="w-full">Đăng nhập</Button>
      <button type="button" onClick={forgot} disabled={busy} className="w-full text-center text-xs text-coal-500 hover:text-coal-900">
        Quên mật khẩu?
      </button>
    </form>
  );
}
