import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { apiPage } from "@/quan-tri/lib/api";
import type { LibraryDetail, LibraryList } from "@/quan-tri/lib/data/library";
import { MiniAction, UploadButton } from "@/quan-tri/components/admin/action-bar";
import { LibraryForm } from "@/quan-tri/components/admin/library-form";
import { archiveItem, removeFile } from "../actions";

export const metadata = { title: "Sách, tài liệu" };

export default async function LibraryItemPage({ params }: PageProps<"/admin/thu-vien/[id]">) {
  const { id } = await params;
  const item = id === "moi" ? null : await apiPage<LibraryDetail>(`/api/library/items/${encodeURIComponent(id)}`);
  const categories = item?.categories ?? (await apiPage<LibraryList>("/api/library/items")).categories;
  return (
    <main className="space-y-6">
      <div>
        <Link href="/admin/thu-vien" className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> Thư viện mở
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">{item?.title ?? "Thêm sách, tài liệu"}</h1>
      </div>
      {item && (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="flex gap-4 rounded-xl border border-line bg-white p-5">
            {item.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.cover} alt="" className="h-28 w-20 rounded object-cover" />
            ) : (
              <span className="grid h-28 w-20 shrink-0 place-items-center rounded bg-coal-100 text-center text-xs text-coal-500">Chưa có bìa</span>
            )}
            <UploadButton url={`/api/library/items/${item.id}/cover`} accept="image/jpeg,image/png,image/webp" label="Tải ảnh bìa" hint="JPG, PNG, WEBP — tối đa 10 MB" />
          </section>
          <section className="space-y-2 rounded-xl border border-line bg-white p-5 text-sm">
            <h2 className="font-semibold">Tệp tải về</h2>
            {item.file && (
              <p className="flex items-center gap-3">
                <a href={item.file.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate font-medium underline">
                  {item.file.name}
                </a>
                <MiniAction label="Gỡ tệp" confirm="Gỡ tệp này?" run={removeFile.bind(null, item.id)} />
              </p>
            )}
            {item.rights === "none" ? (
              <p className="text-coal-500">Chỉ được kèm tệp khi có quyền chia sẻ. Chọn quyền chia sẻ và ghi nguồn ở form bên dưới, bấm Lưu, rồi tải tệp lên.</p>
            ) : (
              <UploadButton url={`/api/library/items/${item.id}/file`} label={item.file ? "Thay tệp" : "Tải tệp lên"} />
            )}
          </section>
        </div>
      )}
      <LibraryForm item={item} categories={categories} />
      {item && <MiniAction label="Cất khỏi thư viện" confirm="Cất mục này khỏi thư viện? Lịch sử mượn và đánh giá vẫn được giữ." run={archiveItem.bind(null, item.id)} />}
    </main>
  );
}
