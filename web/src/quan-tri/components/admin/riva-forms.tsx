"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { clb } from "@clb/shared/blueprints/clb";
import { saveAdvisor, saveSponsor } from "@/app/(quan-tri)/admin/riva/actions";
import { Button } from "@/quan-tri/components/ui/button";
import { FieldsGroup } from "@/quan-tri/components/fields/fields-group";
import { FormProvider } from "@/quan-tri/components/fields/form-context";

type Club = { id: string; name: string };
type Pair = { vi: string; en: string };
export type AdvisorRow = { id: string; name: string; position: Pair; field: Pair; bio: Pair; photo: string; club_ids: string[]; published: boolean; sort: number };

/** Hồ sơ bảo trợ (RIVA01): cùng các ô với mục "Đơn vị bảo trợ" trong nội dung website */
export function SponsorForm({ initial, siteSlug }: { initial: Record<string, unknown>; siteSlug: string }) {
  const [data, setData] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <FormProvider value={{ site: siteSlug, siteUrl: "", relations: {} }}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveSponsor(data);
            setMsg(r.ok ? { ok: true, text: "Đã lưu — trang Đối tác & Bảo trợ đã cập nhật" } : { ok: false, text: r.error });
          });
        }}
      >
        <FieldsGroup fields={clb.singletons.sponsor.fields} value={data} onChange={setData} />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={pending}>
            Lưu hồ sơ bảo trợ
          </Button>
          {msg && <p className={msg.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{msg.text}</p>}
        </div>
      </form>
    </FormProvider>
  );
}

export function AdvisorForm({ advisor: a, clubs }: { advisor?: AdvisorRow; clubs: Club[] }) {
  const [state, action, pending] = useActionState(saveAdvisor.bind(null, a?.id ?? ""), null);
  const two = (label: string, key: "position" | "field" | "bio", area = false) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {(["vi", "en"] as const).map((l) => (
        <label key={l} className="block space-y-1 text-sm font-medium">
          {label} ({l === "vi" ? "tiếng Việt" : "tiếng Anh"})
          {area ? <textarea name={`${key}_${l}`} rows={3} defaultValue={a?.[key]?.[l]} className="field" /> : <input name={`${key}_${l}`} defaultValue={a?.[key]?.[l]} className="field" />}
        </label>
      ))}
    </div>
  );
  return (
    <form action={action} key={!a && state?.ok ? "added" : "form"} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <label className="block space-y-1 text-sm font-medium">
          Họ và tên
          <input name="name" required maxLength={120} defaultValue={a?.name} className="field" />
        </label>
        <label className="block space-y-1 text-sm font-medium">
          Thứ tự
          <input type="number" name="sort" min={0} defaultValue={a?.sort ?? 0} className="field" />
        </label>
      </div>
      {two("Chức danh, đơn vị", "position")}
      {two("Lĩnh vực", "field")}
      {two("Giới thiệu", "bio", true)}
      <fieldset className="text-sm">
        <legend className="font-medium">CLB phụ trách</legend>
        <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1.5">
          {clubs.map((c) => (
            <label key={c.id} className="inline-flex items-center gap-2">
              <input type="checkbox" name="club_ids" value={c.id} defaultChecked={a?.club_ids.includes(c.id)} /> {c.name}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="published" defaultChecked={a?.published} /> Hiện trên trang web (đã được người này đồng ý)
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={pending}>
          {a ? "Lưu" : "Thêm cố vấn"}
        </Button>
        {state && <p className={state.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{state.text}</p>}
      </div>
    </form>
  );
}

/** CLB xin dùng tên / logo RIVA, kèm bản thiết kế */
export function BrandForm({ clubs }: { clubs: Club[] }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      ref={form}
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const body = new FormData(e.currentTarget);
        const file = body.get("file");
        if (file instanceof File && !file.size) body.delete("file");
        start(async () => {
          const res = await fetch("/api/riva/brand", { method: "POST", body });
          if (!res.ok) return setMsg({ ok: false, text: ((await res.json().catch(() => null)) as { message?: string } | null)?.message ?? "Chưa gửi được" });
          form.current?.reset();
          setMsg({ ok: true, text: "Đã gửi cho Đại diện RIVA." });
          router.refresh();
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1 text-sm font-medium">
          Câu lạc bộ
          <select name="club_id" required defaultValue={clubs.length === 1 ? clubs[0].id : ""} className="field">
            <option value="">Chọn CLB</option>
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm font-medium">
          Ấn phẩm / nội dung
          <input name="title" required maxLength={200} placeholder="vd Poster triển lãm tháng 3" className="field" />
        </label>
      </div>
      <label className="block space-y-1 text-sm font-medium">
        Mục đích và cách dùng tên, logo RIVA
        <textarea name="purpose" required rows={3} maxLength={3000} className="field" />
      </label>
      <label className="block space-y-1 text-sm font-medium">
        Bản thiết kế (ảnh, PDF)
        <input type="file" name="file" className="block text-sm font-normal" />
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={pending}>
          Gửi RIVA duyệt
        </Button>
        {msg && <p className={msg.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{msg.text}</p>}
      </div>
    </form>
  );
}
