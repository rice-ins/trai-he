"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import type { Fields } from "@clb/shared/blueprints/types";
import { saveEntry } from "@/app/(quan-tri)/admin/[site]/actions";
import { Button } from "@/quan-tri/components/ui/button";
import { FieldsGroup } from "@/quan-tri/components/fields/fields-group";
import { FormProvider, type FormCtx } from "@/quan-tri/components/fields/form-context";
import { DeleteEntryButton } from "./delete-entry-button";

type Props = {
  ctx: FormCtx;
  section: string;
  fields: Fields;
  initial: Record<string, unknown>;
  /** collection: mã hiện tại ("" = mục mới); singleton: undefined */
  slug?: string;
  published?: boolean;
  /** khung xem trước phía trên form (khai báo ở blueprint) */
};

/** Form sửa 1 mục theo blueprint. Lưu → kiểm tra ở server → ghi DB → trang web tự cập nhật */
export function EntryForm({ ctx, section, fields, initial, slug, published = true }: Props) {
  const router = useRouter();
  const isCollection = slug !== undefined;
  const [data, setData] = useState(initial);
  const [code, setCode] = useState(slug ?? "");
  const [pub, setPub] = useState(published);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const res = await saveEntry({ site: ctx.site, section, slug: isCollection ? code : "_", originalSlug: slug || undefined, data, published: pub });
      if (!res.ok) return setMsg({ ok: false, text: res.error });
      setMsg({ ok: true, text: res.synced ? "Đã lưu — trang web đã cập nhật" : `Đã lưu. Chưa báo được trang web: ${res.note}` });
      if (isCollection && res.slug !== slug) router.replace(`/admin/${ctx.site}/${section}/${res.slug}`);
    });

  return (
    <FormProvider value={ctx}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="space-y-6"
      >
        {isCollection && (
          <div className="grid gap-4 rounded-xl bg-coal-100/60 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Mã (dùng trong đường dẫn)</span>
              <input className="field" required pattern="[a-z0-9-]+" placeholder="vi-du-ma-moi" value={code} onChange={(e) => setCode(e.target.value.toLowerCase())} />
            </label>
            <label className="flex items-center gap-2 pb-2 text-sm font-medium">
              <input type="checkbox" className="size-4 accent-brand-500" checked={pub} onChange={(e) => setPub(e.target.checked)} />
              Hiện trên trang web
            </label>
          </div>
        )}


        <FieldsGroup fields={fields} value={data} onChange={setData} />

        <div className="sticky bottom-0 -mx-6 flex flex-wrap items-center gap-3 border-t border-line bg-white/95 px-6 py-3 backdrop-blur">
          <Button type="submit" disabled={pending}>
            <Save className="size-4" /> {pending ? "Đang lưu…" : "Lưu"}
          </Button>
          {msg && <p className={msg.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{msg.text}</p>}
          {isCollection && slug && <DeleteEntryButton site={ctx.site} collection={section} slug={slug} />}
        </div>
      </form>
    </FormProvider>
  );
}
