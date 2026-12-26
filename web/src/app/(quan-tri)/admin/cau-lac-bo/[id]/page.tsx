import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { CLUB_FIELDS } from "@clb/shared/blueprints/club";
import { emptyObject } from "@clb/shared/blueprints/to-zod";
import { apiPage } from "@/quan-tri/lib/api";
import type { Club } from "@/lib/clubs";
import { ClubForm } from "@/quan-tri/components/admin/club-form";
import { ClubAnnounce } from "@/quan-tri/components/admin/club-announce";

type ClubAdmin = Club & { full: boolean; members: number; board: { role: string; label: string; name: string; email: string }[] };

/** Sửa thông tin 1 CLB ("moi" = thêm CLB mới) */
export default async function ClubEditPage({ params }: PageProps<"/admin/cau-lac-bo/[id]">) {
  const { id } = await params;
  const isNew = id === "moi";
  // kiểm tra quyền cả khi tạo mới: không có quyền thì API trả 403 → trang 404
  const club = isNew ? (await apiPage<Club[]>("/api/clubs"), null) : await apiPage<ClubAdmin>(`/api/clubs/${encodeURIComponent(id)}`);

  return (
    <main className="space-y-6">
      <div>
        <Link href="/admin/cau-lac-bo" className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> Câu lạc bộ
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">{club ? club.name.vi : "Thêm câu lạc bộ"}</h1>
      </div>
      {club && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="font-semibold">Ban chủ nhiệm và cố vấn</h2>
            {club.board.length === 0 ? (
              <p className="mt-2 text-sm text-coal-500">Chưa phân công. Ban điều hành phân công ở mục Phân quyền.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {club.board.map((b) => (
                  <li key={b.role + b.email} className="flex justify-between gap-3">
                    <span className="font-medium">{b.name || b.email}</span>
                    <span className="text-coal-500">{b.label}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-sm text-coal-500">
              {club.members} thành viên đang hoạt động ·{" "}
              <Link href={`/admin/thanh-vien?clb=${club.id}`} className="font-medium text-coal-900 underline">
                Xem danh sách
              </Link>{" "}
              ·{" "}
              <Link href={`/admin/du-an?clb=${club.id}`} className="font-medium text-coal-900 underline">
                Dự án
              </Link>
            </p>
          </section>
          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="mb-3 font-semibold">Gửi thông báo cho thành viên</h2>
            <ClubAnnounce id={club.id} members={club.members} />
          </section>
        </div>
      )}
      {club && !club.full && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Bạn sửa được nội dung giới thiệu, lịch sinh hoạt và mở / đóng đợt tuyển. Mã CLB, đường dẫn và trạng thái hoạt động do Ban điều hành quản lý.</p>}
      <ClubForm id={club?.id ?? ""} siteSlug={process.env.SITE_SLUG || "clb"} publicPath={club && club.status !== "archived" ? `/vi/cau-lac-bo/${club.slug}` : ""} initial={{ ...emptyObject(CLUB_FIELDS), ...(club ?? {}) }} />
    </main>
  );
}
