"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addProjectMember } from "@/app/(quan-tri)/admin/du-an/actions";
import { Button } from "@/quan-tri/components/ui/button";

/** Thêm thành viên CLB vào dự án */
export function AddTeamMember({ projectId, candidates }: { projectId: string; candidates: { id: string; name: string; code: string }[] }) {
  const router = useRouter();
  const [who, setWho] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (candidates.length === 0) return <p className="text-xs text-coal-500">Mọi thành viên của CLB đã ở trong dự án.</p>;
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await addProjectMember(projectId, who);
          setError(r.ok ? "" : r.error);
          if (r.ok) {
            setWho("");
            router.refresh();
          }
        });
      }}
    >
      <select required aria-label="Thành viên" value={who} onChange={(e) => setWho(e.target.value)} className="field w-auto min-w-56">
        <option value="">Thêm thành viên…</option>
        {candidates.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} {c.code && `(${c.code})`}
          </option>
        ))}
      </select>
      <Button size="sm" variant="outline" disabled={pending || !who}>
        Thêm
      </Button>
      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </form>
  );
}
