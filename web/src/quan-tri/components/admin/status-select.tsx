"use client";

import { useTransition } from "react";
import { setSubmissionStatus } from "@/app/(quan-tri)/admin/[site]/dang-ky/actions";
import type { Submission } from "@/quan-tri/lib/data/types";
import { cn } from "@/quan-tri/lib/cn";
import { statusLabels } from "@/quan-tri/lib/data/status-labels";

const tone: Record<Submission["status"], string> = {
  moi: "bg-brand-500 text-coal-950",
  "da-lien-he": "bg-blue-100 text-blue-800",
  xong: "bg-coal-100 text-coal-500",
};

/** Ô đổi trạng thái ngay trong bảng */
export function StatusSelect({ site, id, status }: { site: string; id: string; status: Submission["status"] }) {
  const [pending, start] = useTransition();
  return (
    <select
      disabled={pending}
      value={status}
      aria-label="Trạng thái"
      onChange={(e) => start(() => setSubmissionStatus(site, id, e.target.value))}
      className={cn("rounded-full border-0 px-2.5 py-1 text-xs font-semibold", tone[status])}
    >
      {Object.entries(statusLabels).map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}
