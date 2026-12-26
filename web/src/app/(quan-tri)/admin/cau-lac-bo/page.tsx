import Link from "next/link";
import { Plus } from "lucide-react";
import { CLUB_STATUS_OPTIONS } from "@clb/shared/blueprints/club";
import { apiPage } from "@/quan-tri/lib/api";
import { requireUser } from "@/quan-tri/lib/data/session";
import type { Club } from "@/lib/clubs";
import { cn } from "@/quan-tri/lib/cn";

export const metadata = { title: "Câu lạc bộ" };

const statusLabel = Object.fromEntries(CLUB_STATUS_OPTIONS.map((o) => [o.value, o.label.replace(/ \(.*\)$/, "")]));
const tone: Record<string, string> = { active: "bg-green-100 text-green-800", paused: "bg-amber-100 text-amber-800", archived: "bg-coal-100 text-coal-500" };

/** Danh sách CLB (UI16): Super Admin / Ban điều hành tạo, sửa, tạm dừng, mở thêm CLB. Không có quyền → 404 */
export default async function ClubsAdminPage() {
  const [clubs, { user }] = await Promise.all([apiPage<Club[]>("/api/clubs"), requireUser()]);
  return (
    <main className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">
            Câu lạc bộ <span className="text-base font-normal text-coal-500">({clubs.length})</span>
          </h1>
          <p className="mt-1 text-sm text-coal-500">Thông tin hiện trên trang web. Bấm Lưu là trang web cập nhật ngay.</p>
        </div>
        {user.cms && <Link href="/admin/cau-lac-bo/moi" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-brand-500 px-4 text-sm font-semibold hover:bg-brand-400">
          <Plus className="size-4" /> Thêm CLB
        </Link>}
      </div>
      <ul className="divide-y divide-line rounded-xl border border-line bg-white">
        {clubs.map((c) => (
          <li key={c.id} className="relative flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-coal-100/40">
            <span className="w-20 shrink-0 text-xs font-semibold text-coal-500">{c.club_code}</span>
            <Link href={`/admin/cau-lac-bo/${c.id}`} className="min-w-0 flex-1 font-medium text-coal-900 after:absolute after:inset-0">
              {c.name.vi}
              <span className="ml-2 text-sm font-normal text-coal-500">{c.name.en}</span>
            </Link>
            {c.status === "active" && <span className="text-xs text-coal-500">{c.recruiting ? "Đang tuyển" : "Đóng tuyển"}</span>}
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", tone[c.status])}>{statusLabel[c.status]}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
