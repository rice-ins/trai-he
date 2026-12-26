"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/quan-tri/components/ui/button";

export type BarAction = { action: string; label: string; variant?: "primary" | "dark" | "outline" | "danger"; /** nhãn ô nhập; có = phải ghi nội dung mới làm được */ comment?: string; /** ô nhập không bắt buộc */ optional?: boolean };
type Result = { ok: true } | { ok: false; error: string };

/**
 * Dãy nút đổi trạng thái dùng chung (dự án, nhiệm vụ, sự kiện, hồ sơ năng lực…). Chỉ nhận các thao tác API cho phép ở trạng thái hiện tại;
 * thao tác cần lý do / nội dung thì mở ô nhập trước khi gửi.
 */
export function ActionBar({ actions, run }: { actions: BarAction[]; run: (action: string, comment: string) => Promise<Result> }) {
  const router = useRouter();
  const [open, setOpen] = useState<BarAction | null>(null);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (actions.length === 0) return null;

  const go = (a: BarAction) =>
    start(async () => {
      setError("");
      const r = await run(a.action, comment);
      if (!r.ok) return setError(r.error);
      setOpen(null);
      setComment("");
      router.refresh();
    });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <Button key={a.action} size="sm" variant={a.variant ?? "outline"} disabled={pending} onClick={() => (a.comment ? (setOpen(open?.action === a.action ? null : a), setError("")) : go(a))}>
            {a.label}
          </Button>
        ))}
      </div>
      {open && (
        <div className="space-y-2 rounded-lg bg-coal-100/60 p-3">
          <label className="block text-xs font-medium text-coal-700">
            {open.comment}
            <textarea autoFocus rows={3} maxLength={5000} value={comment} onChange={(e) => setComment(e.target.value)} className="field mt-1" />
          </label>
          <div className="flex gap-2">
            <Button size="sm" variant="dark" disabled={pending || (!open.optional && !comment.trim())} onClick={() => go(open)}>
              {open.label}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(null)}>
              Thôi
            </Button>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

/** Nút nhỏ chạy 1 thao tác (gỡ người, xoá tệp…) rồi làm mới trang */
export function MiniAction({ label, run, confirm: ask }: { label: string; run: () => Promise<Result>; confirm?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        className="text-xs font-medium text-coal-500 hover:text-red-700 disabled:opacity-50"
        onClick={() => {
          if (ask && !window.confirm(ask)) return;
          start(async () => {
            const r = await run();
            if (r.ok) router.refresh();
            else setError(r.error);
          });
        }}
      >
        {label}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}

/** Tải 1 tệp lên API (qua đường chuyển tiếp của Next, kèm cookie đăng nhập) rồi làm mới trang */
export function UploadButton({ url, accept, label = "Tải tệp lên", hint = "Ảnh, PDF, Word, Excel, PowerPoint, MP4 — tối đa 20 MB" }: { url: string; accept?: string; label?: string; hint?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <div>
      <label className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-line bg-white px-3 text-xs font-semibold hover:border-coal-300">
        {pending ? "Đang tải…" : label}
        <input
          type="file"
          accept={accept}
          className="sr-only"
          disabled={pending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (file.size > 20 * 1024 * 1024) return setError("Tệp lớn hơn 20 MB");
            start(async () => {
              setError("");
              const body = new FormData();
              body.append("file", file);
              const res = await fetch(url, { method: "POST", body });
              if (!res.ok) return setError(((await res.json().catch(() => null)) as { message?: string } | null)?.message ?? "Chưa tải được tệp");
              router.refresh();
            });
          }}
        />
      </label>
      <p className={error ? "mt-1 text-xs text-red-600" : "mt-1 text-xs text-coal-500"}>{error || hint}</p>
    </div>
  );
}
