"use client";

import { useActionState, useState } from "react";
import { FILE_ACCESS, FILE_ACCESS_LABELS, LIBRARY_KIND_LABELS, LIBRARY_KINDS, RIGHTS, RIGHTS_LABELS } from "@clb/shared/domain/library";
import { addCategory, saveItem } from "@/app/(quan-tri)/admin/thu-vien/actions";
import { Button } from "@/quan-tri/components/ui/button";
import type { Category, LibraryDetail } from "@/quan-tri/lib/data/library";

const L = ({ label, hint, children, wide }: { label: string; hint?: string; children: React.ReactNode; wide?: boolean }) => (
  <label className={`block space-y-1 text-sm font-medium ${wide ? "sm:col-span-2" : ""}`}>
    {label}
    {children}
    {hint && <span className="block text-xs font-normal text-coal-500">{hint}</span>}
  </label>
);

/** Form sách / tài liệu. Muốn kèm tệp tải về phải khai quyền chia sẻ và nguồn trước (SRS 3.6) */
export function LibraryForm({ item, categories }: { item: LibraryDetail | null; categories: Category[] }) {
  const [state, action, pending] = useActionState(saveItem.bind(null, item?.id ?? ""), null);
  const [rights, setRights] = useState<string>(item?.rights ?? "none");
  return (
    <form action={action} className="space-y-5 rounded-xl border border-line bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <L label="Tên sách / tài liệu" wide>
          <input name="title" required maxLength={300} defaultValue={item?.title} className="field" />
        </L>
        <L label="Loại">
          <select name="kind" defaultValue={item?.kind ?? "book"} className="field">
            {LIBRARY_KINDS.map((k) => (
              <option key={k} value={k}>
                {LIBRARY_KIND_LABELS[k].vi}
              </option>
            ))}
          </select>
        </L>
        <L label="Thể loại">
          <select name="category_id" defaultValue={item?.category_id ?? ""} className="field">
            <option value="">Chưa phân loại</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name.vi}
              </option>
            ))}
          </select>
        </L>
        <L label="Tác giả" hint="Nhiều người thì cách nhau bằng dấu phẩy">
          <input name="authors" maxLength={1000} defaultValue={item?.authors.join(", ")} className="field" />
        </L>
        <L label="Chủ đề" hint="Cách nhau bằng dấu phẩy, vd thiếu nhi, khoa học">
          <input name="topics" maxLength={1000} defaultValue={item?.topics.join(", ")} className="field" />
        </L>
        <L label="Nhà xuất bản">
          <input name="publisher" maxLength={200} defaultValue={item?.publisher} className="field" />
        </L>
        <div className="grid grid-cols-2 gap-4">
          <L label="Năm">
            <input type="number" name="year" min={1000} max={2100} defaultValue={item?.year ?? ""} className="field" />
          </L>
          <L label="Ngôn ngữ">
            <select name="language" defaultValue={item?.language ?? "vi"} className="field">
              <option value="vi">Tiếng Việt</option>
              <option value="en">Tiếng Anh</option>
              <option value="other">Khác</option>
            </select>
          </L>
        </div>
        <L label="Bài giới thiệu (tiếng Việt)" wide>
          <textarea name="intro_vi" rows={5} maxLength={20000} defaultValue={item?.intro.vi} className="field" />
        </L>
        <L label="Bài giới thiệu (tiếng Anh)" wide>
          <textarea name="intro_en" rows={3} maxLength={20000} defaultValue={item?.intro.en} className="field" />
        </L>
        <L label="Số bản cho mượn" hint="0 = không có sách giấy để mượn">
          <input type="number" name="copies_total" min={0} max={10000} defaultValue={item?.copies_total ?? 1} className="field" />
        </L>
        <L label="Quyền chia sẻ tệp">
          <select name="rights" value={rights} onChange={(e) => setRights(e.target.value)} className="field">
            {RIGHTS.map((r) => (
              <option key={r} value={r}>
                {RIGHTS_LABELS[r].vi}
              </option>
            ))}
          </select>
        </L>
        {rights !== "none" && (
          <>
            <L label="Nguồn / căn cứ của quyền chia sẻ" hint="vd link giấy phép, email cho phép của tác giả ngày…">
              <input name="rights_note" required maxLength={500} defaultValue={item?.rights_note} className="field" />
            </L>
            <L label="Ai tải được">
              <select name="file_access" defaultValue={item?.file_access ?? "members"} className="field">
                {FILE_ACCESS.map((a) => (
                  <option key={a} value={a}>
                    {FILE_ACCESS_LABELS[a].vi}
                  </option>
                ))}
              </select>
            </L>
          </>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="published" defaultChecked={item?.published ?? true} /> Hiện trên trang web
        </label>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Đang lưu…" : "Lưu"}
        </Button>
        {state && <p className={state.ok ? "text-sm text-green-700" : "text-sm text-red-600"}>{state.text}</p>}
      </div>
    </form>
  );
}

export function CategoryForm() {
  const [state, action, pending] = useActionState(addCategory, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input name="name_vi" required maxLength={100} placeholder="Tên thể loại" aria-label="Tên thể loại" className="field w-auto" />
      <input name="name_en" maxLength={100} placeholder="Tên tiếng Anh" aria-label="Tên tiếng Anh" className="field w-auto" />
      <Button size="sm" variant="outline" disabled={pending}>
        Thêm thể loại
      </Button>
      {state && !state.ok && <p className="w-full text-sm text-red-600">{state.text}</p>}
    </form>
  );
}
