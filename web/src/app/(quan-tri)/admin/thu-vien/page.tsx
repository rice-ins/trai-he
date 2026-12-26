import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { LIBRARY_KIND_LABELS, LIBRARY_KINDS } from "@clb/shared/domain/library";
import { apiPage } from "@/quan-tri/lib/api";
import type { LibraryList } from "@/quan-tri/lib/data/library";
import { MiniAction } from "@/quan-tri/components/admin/action-bar";
import { CategoryForm } from "@/quan-tri/components/admin/library-form";
import { LibraryTabs } from "@/quan-tri/components/admin/library-tabs";
import { removeCategory } from "./actions";

export const metadata = { title: "Thư viện mở" };

export default async function LibraryPage({ searchParams }: PageProps<"/admin/thu-vien">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const f = { q: one("q"), kind: one("loai"), category: one("the-loai") };
  const data = await apiPage<LibraryList>("/api/library/items", { query: f });
  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Thư viện mở</h1>
        <Link href="/admin/thu-vien/moi" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">
          <Plus className="size-4" /> Thêm sách, tài liệu
        </Link>
      </div>
      <LibraryTabs current="sach" />
      {(data.requested_loans > 0 || data.pending_reviews > 0) && (
        <p className="rounded-lg bg-brand-50 p-3 text-sm">
          {data.requested_loans > 0 && (
            <Link href="/admin/thu-vien/muon-tra?trang-thai=requested" className="mr-4 font-semibold underline">
              {data.requested_loans} yêu cầu mượn chờ giao sách
            </Link>
          )}
          {data.pending_reviews > 0 && (
            <Link href="/admin/thu-vien/danh-gia?trang-thai=pending" className="font-semibold underline">
              {data.pending_reviews} đánh giá chờ duyệt
            </Link>
          )}
        </p>
      )}
      <form className="grid gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-[minmax(0,2fr)_1fr_1fr_auto]">
        <label className="relative block">
          <span className="sr-only">Tìm sách</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-coal-500" aria-hidden />
          <input name="q" defaultValue={f.q} placeholder="Tên, tác giả, chủ đề" className="field pl-9" />
        </label>
        <select name="loai" defaultValue={f.kind} aria-label="Loại" className="field">
          <option value="">Sách và tài liệu</option>
          {LIBRARY_KINDS.map((k) => (
            <option key={k} value={k}>
              {LIBRARY_KIND_LABELS[k].vi}
            </option>
          ))}
        </select>
        <select name="the-loai" defaultValue={f.category} aria-label="Thể loại" className="field">
          <option value="">Mọi thể loại</option>
          {data.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name.vi}
            </option>
          ))}
        </select>
        <button className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">Lọc</button>
      </form>
      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-coal-500">Chưa có sách, tài liệu nào.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {data.items.map((i) => (
            <li key={i.id} className="relative grid gap-1 px-4 py-3 text-sm hover:bg-coal-100/40 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <Link href={`/admin/thu-vien/${i.id}`} className="font-medium text-coal-900 after:absolute after:inset-0">
                  {i.title}
                </Link>
                <p className="truncate text-coal-500">{i.authors.join(", ")}</p>
              </div>
              <p className="text-coal-700">
                {LIBRARY_KIND_LABELS[i.kind].vi}
                {i.category && ` · ${i.category}`}
              </p>
              <p className="text-coal-500 md:text-right">
                {i.copies_total > 0 && `Còn ${i.copies_total - i.copies_out}/${i.copies_total} bản`}
                {i.has_file && " · Có tệp"}
                {!i.published && " · Đang ẩn"}
              </p>
            </li>
          ))}
        </ul>
      )}
      <section className="space-y-3 rounded-xl border border-line bg-white p-5">
        <h2 className="font-semibold">Thể loại</h2>
        <ul className="flex flex-wrap gap-2 text-sm">
          {data.categories.map((c) => (
            <li key={c.id} className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1">
              {c.name.vi} <MiniAction label="Xoá" confirm={`Xoá thể loại ${c.name.vi}?`} run={removeCategory.bind(null, c.id)} />
            </li>
          ))}
        </ul>
        <CategoryForm />
      </section>
    </main>
  );
}
