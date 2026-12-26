"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Save } from "lucide-react";
import { CLUB_FIELDS } from "@clb/shared/blueprints/club";
import { saveClub } from "@/app/(quan-tri)/admin/cau-lac-bo/actions";
import { Button } from "@/quan-tri/components/ui/button";
import { FieldsGroup } from "@/quan-tri/components/fields/fields-group";
import { FormProvider } from "@/quan-tri/components/fields/form-context";

/** Form thông tin CLB — các ô sinh từ CLUB_FIELDS (cùng khai báo mà API dùng để kiểm tra) */
export function ClubForm({ id, siteSlug, publicPath, initial }: { id: string; siteSlug: string; publicPath: string; initial: Record<string, unknown> }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const res = await saveClub(id, data);
      if (!res.ok) return setMsg({ ok: false, text: res.error });
      setMsg({ ok: true, text: "Đã lưu — trang web đã cập nhật" });
      if (!id) router.replace(`/admin/cau-lac-bo/${res.id}`);
      else router.refresh();
    });

  return (
    // ô ảnh tải lên qua kho ảnh của site nội dung
    <FormProvider value={{ site: siteSlug, siteUrl: "", relations: {} }}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="space-y-6"
      >
        <FieldsGroup fields={CLUB_FIELDS} value={data} onChange={setData} />
        <div className="sticky bottom-0 -mx-6 flex flex-wrap items-center gap-3 border-t border-line bg-white/95 px-6 py-3 backdrop-blur">
          <Button type="submit" disabled={pending}>
            <Save className="size-4" /> {pending ? "Đang lưu…" : "Lưu"}
          </Button>
          {msg && <p className={msg.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{msg.text}</p>}
          {publicPath && (
            <a href={publicPath} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-coal-500 hover:text-coal-900">
              Xem trên trang web <ExternalLink className="size-3.5" aria-hidden />
            </a>
          )}
        </div>
      </form>
    </FormProvider>
  );
}
