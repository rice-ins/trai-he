import { requireSite } from "@/quan-tri/lib/data/session";
import { api } from "@/quan-tri/lib/api";
import { InviteForm } from "@/quan-tri/components/admin/invite-form";
import { removeMember } from "./actions";

export const metadata = { title: "Người sửa nội dung" };

/**
 * Ai đang quản trị site này; owner mời / gỡ thành viên.
 * Super Admin / Ban điều hành tự có quyền (auto) — không gỡ ở đây; gỡ vai trò ở trang Phân quyền thì mất quyền.
 */
export default async function MembersPage({ params }: PageProps<"/admin/[site]/thanh-vien">) {
  const { site: slug } = await params;
  const { site, role, user } = await requireSite(slug);
  const members = await api<{ user_id: string; role: "owner" | "editor"; email: string; auto?: boolean }[]>(`/api/sites/${site.slug}/members`);

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">Người sửa nội dung</h1>
      {role === "owner" && <InviteForm site={site.slug} />}
      <ul className="divide-y divide-line rounded-xl border border-line">
        {members.map((m) => (
          <li key={m.user_id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span>
              {m.email} {m.user_id === user.id && <span className="text-coal-500">(bạn)</span>}
              <span className="ml-2 rounded-full bg-coal-100 px-2 py-0.5 text-xs">{m.role === "owner" ? "Owner" : "Biên tập"}</span>
              {m.auto && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-xs text-coal-700">{m.role === "owner" ? "Super Admin" : "Ban điều hành"} · tự động</span>}
            </span>
            {role === "owner" && m.user_id !== user.id && !m.auto && (
              <form action={removeMember.bind(null, site.slug, m.user_id)}>
                <button className="text-xs text-red-600 hover:underline">Gỡ quyền</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <p className="text-sm text-coal-500">
        <strong>Super Admin</strong> (Owner) và <strong>Ban điều hành</strong> (Biên tập) tự có quyền sửa nội dung website. Ngoài ra Owner có thể mời thêm người chỉ sửa nội dung ở ô phía trên.
      </p>
    </main>
  );
}
