"use client";

import { useState, useTransition } from "react";
import { MEMBERSHIP_ACTION_LABELS, MEMBERSHIP_RULES, membershipActionsFor, type MembershipAction, type MembershipStatus } from "@clb/shared/domain/member";
import { addToClub, decideMembership, lockAccount } from "@/app/(quan-tri)/admin/thanh-vien/actions";
import { Button } from "@/quan-tri/components/ui/button";

type Result = { ok: true } | { ok: false; error: string };

/** Các nút xử lý 1 yêu cầu tham gia: chỉ hiện thao tác hợp lệ ở trạng thái hiện tại; thao tác cần lý do thì mở ô nhập */
export function MembershipActions({ id, status }: { id: string; status: MembershipStatus }) {
  const actions = membershipActionsFor(status, "staff");
  const [open, setOpen] = useState<MembershipAction | null>(null);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (actions.length === 0) return null;

  const run = (action: MembershipAction) =>
    start(async () => {
      setError("");
      const r = (await decideMembership(id, action, comment)) as Result;
      if (!r.ok) return setError(r.error);
      setOpen(null);
      setComment("");
    });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <Button
            key={a}
            size="sm"
            variant={a === "approve" || a === "restore" ? "primary" : a === "reject" || a === "end" ? "danger" : "outline"}
            disabled={pending}
            onClick={() => (MEMBERSHIP_RULES[a].comment ? (setOpen(open === a ? null : a), setError("")) : run(a))}
          >
            {MEMBERSHIP_ACTION_LABELS[a].vi}
          </Button>
        ))}
      </div>
      {open && (
        <div className="space-y-2 rounded-lg bg-coal-100/60 p-3">
          <label className="block text-xs font-medium text-coal-700">
            {open === "request_info" ? "Nội dung cần bổ sung (thành viên sẽ đọc được)" : "Lý do (thành viên sẽ đọc được)"}
            <textarea autoFocus rows={2} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} className="field mt-1" />
          </label>
          <div className="flex gap-2">
            <Button size="sm" variant="dark" disabled={pending || !comment.trim()} onClick={() => run(open)}>
              {MEMBERSHIP_ACTION_LABELS[open].vi}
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

/** Đưa thành viên vào thêm 1 CLB */
export function AddToClub({ userId, clubs }: { userId: string; clubs: { id: string; name: string }[] }) {
  const [club, setClub] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (clubs.length === 0) return null;
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = (await addToClub(userId, club)) as Result;
          setError(r.ok ? "" : r.error);
          if (r.ok) setClub("");
        });
      }}
    >
      <select required aria-label="Câu lạc bộ" value={club} onChange={(e) => setClub(e.target.value)} className="field w-auto min-w-56">
        <option value="">Thêm vào câu lạc bộ…</option>
        {clubs.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <Button size="sm" variant="outline" disabled={pending || !club}>
        Thêm
      </Button>
      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </form>
  );
}

/** Khoá / mở khoá tài khoản (khoá phải ghi lý do) */
export function LockAccount({ userId, locked }: { userId: string; locked: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (value: boolean) =>
    start(async () => {
      const r = (await lockAccount(userId, value, reason)) as Result;
      setError(r.ok ? "" : r.error);
      if (r.ok) {
        setOpen(false);
        setReason("");
      }
    });
  return (
    <div className="space-y-2">
      {locked ? (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run(false)}>
          Mở khoá tài khoản
        </Button>
      ) : (
        <Button size="sm" variant="danger" disabled={pending} onClick={() => setOpen(!open)}>
          Khoá tài khoản
        </Button>
      )}
      {open && !locked && (
        <div className="space-y-2 rounded-lg bg-coal-100/60 p-3">
          <label className="block text-xs font-medium text-coal-700">
            Lý do khoá (ghi vào nhật ký). Tài khoản bị khoá không đăng nhập được.
            <textarea autoFocus rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className="field mt-1" />
          </label>
          <Button size="sm" variant="dark" disabled={pending || !reason.trim()} onClick={() => run(true)}>
            Khoá tài khoản
          </Button>
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
