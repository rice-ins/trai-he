import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { CLUB_FIELDS } from "@clb/shared/blueprints/club";
import { emptyObject } from "@clb/shared/blueprints/to-zod";
import { apiPage } from "@/quan-tri/lib/api";
import type { Club } from "@/lib/clubs";
import { ClubForm } from "@/quan-tri/components/admin/club-form";

/** Sửa thông tin 1 CLB ("moi" = thêm CLB mới) */
export default async function ClubEditPage({ params }: PageProps<"/admin/cau-lac-bo/[id]">) {
  const { id } = await params;
  const isNew = id === "moi";
  // kiểm tra quyền cả khi tạo mới: không có quyền thì API trả 403 → trang 404
  const club = isNew ? (await apiPage<Club[]>("/api/clubs"), null) : await apiPage<Club>(`/api/clubs/${encodeURIComponent(id)}`);

  return (
    <main className="space-y-6">
      <div>
        <Link href="/admin/cau-lac-bo" className="inline-flex items-center gap-1 text-sm text-coal-500 hover:text-coal-900">
          <ChevronLeft className="size-4" /> Câu lạc bộ
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">{club ? club.name.vi : "Thêm câu lạc bộ"}</h1>
      </div>
      <ClubForm id={club?.id ?? ""} siteSlug={process.env.SITE_SLUG || "clb"} publicPath={club && club.status !== "archived" ? `/vi/cau-lac-bo/${club.slug}` : ""} initial={{ ...emptyObject(CLUB_FIELDS), ...(club ?? {}) }} />
    </main>
  );
}
