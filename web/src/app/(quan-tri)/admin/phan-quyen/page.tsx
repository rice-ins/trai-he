import { ROLE_LABELS, type Role } from "@clb/shared/domain/roles";
import { apiPage } from "@/quan-tri/lib/api";
import { GrantRoleForm } from "@/quan-tri/components/admin/grant-role-form";
import { revokeRole } from "./actions";

export const metadata = { title: "Phân quyền" };

type Data = {
  items: { id: string; user_id: string; email: string; role: Role; scope: string; club: string; removable: boolean }[];
  clubs: { id: string; name: string }[];
  grantable: { role: string; label: string; scope: string }[];
};

/** Phân quyền (SRS 2.2): ai giữ vai trò gì, ở đâu. Super Admin cấp mọi vai trò; Ban điều hành phân công ban chủ nhiệm và cố vấn CLB */
export default async function RolesPage() {
  const data = await apiPage<Data>("/api/roles");
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold">Phân quyền</h1>
        <p className="mt-1 text-sm text-coal-500">Quyền của chủ nhiệm, phó chủ nhiệm, cố vấn chỉ có hiệu lực trong câu lạc bộ được giao. Vai trò “Thành viên” tự có khi yêu cầu tham gia được duyệt.</p>
      </div>
      <GrantRoleForm grantable={data.grantable} clubs={data.clubs} />
      <ul className="divide-y divide-line rounded-xl border border-line bg-white">
        {data.items.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="min-w-0">
              <span className="font-medium">{r.email}</span>
              <span className="ml-2 rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold">{ROLE_LABELS[r.role]?.vi ?? r.role}</span>
              <span className="ml-2 text-coal-500">{r.club || "Toàn hệ thống"}</span>
            </span>
            {r.removable && (
              <form action={revokeRole.bind(null, r.id)}>
                <button className="text-xs text-red-600 hover:underline">Gỡ vai trò</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
