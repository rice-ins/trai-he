"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteEntry } from "@/app/(quan-tri)/admin/[site]/actions";
import { Button } from "@/quan-tri/components/ui/button";

/** Xoá mục (có hỏi lại) rồi quay về danh sách */
export function DeleteEntryButton({ site, collection, slug }: { site: string; collection: string; slug: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="danger"
      className="ml-auto"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Xoá "${slug}"? Không hoàn tác được.`)) return;
        start(async () => {
          const res = await deleteEntry(site, collection, slug);
          if (res.ok) router.replace(`/admin/${site}/${collection}`);
          else alert(res.error);
        });
      }}
    >
      <Trash2 className="size-4" /> Xoá
    </Button>
  );
}
