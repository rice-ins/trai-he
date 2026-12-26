import Link from "next/link";
import { apiPage } from "@/quan-tri/lib/api";
import { cn } from "@/quan-tri/lib/cn";

export const metadata = { title: "Nhật ký hệ thống" };

type Log = { id: string; actor_email: string; action: string; detail: string; ip: string; created_at: string };
const GROUPS = [
  { key: "", label: "Tất cả" },
  { key: "auth.", label: "Đăng nhập" },
  { key: "membership.", label: "Duyệt thành viên" },
  { key: "role.", label: "Phân quyền" },
  { key: "account.", label: "Tài khoản" },
  { key: "members.", label: "Xuất dữ liệu" },
];
const LABELS: Record<string, string> = {
  "auth.login": "Đăng nhập", "auth.change-password": "Đổi mật khẩu", "account.verify": "Xác thực email", "account.lock": "Khoá tài khoản", "account.unlock": "Mở khoá tài khoản",
  "membership.approve": "Chấp nhận thành viên", "membership.request_info": "Yêu cầu bổ sung", "membership.reject": "Từ chối thành viên", "membership.resubmit": "Thành viên gửi lại",
  "membership.suspend": "Tạm khoá thành viên", "membership.restore": "Mở khoá thành viên", "membership.end": "Chấm dứt tư cách thành viên", "membership.leave": "Thành viên rời CLB",
  "membership.reapply": "Thành viên đăng ký lại", "membership.add": "Thêm thành viên vào CLB", "role.grant": "Cấp vai trò", "role.revoke": "Gỡ vai trò", "member.update": "Sửa hồ sơ thành viên",
  "members.export": "Xuất danh sách thành viên",
};

/** Nhật ký hệ thống (NFR08): lịch sử đăng nhập, thao tác và phê duyệt quan trọng. Chỉ Super Admin / Ban điều hành */
export default async function AuditPage({ searchParams }: PageProps<"/admin/nhat-ky">) {
  const sp = await searchParams;
  const action = typeof sp.loai === "string" ? sp.loai : "";
  const logs = await apiPage<Log[]>("/api/admin/audit", { query: { action, limit: 300 } });
  const fmt = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold">Nhật ký hệ thống</h1>
        <p className="mt-1 text-sm text-coal-500">300 dòng gần nhất. Nhật ký chỉ ghi thêm, không sửa hay xoá được ở đây.</p>
      </div>
      <nav aria-label="Lọc nhật ký" className="flex flex-wrap gap-2">
        {GROUPS.map((g) => (
          <Link key={g.key} href={g.key ? `?loai=${g.key}` : "?"} className={cn("rounded-full border px-3 py-1 text-xs font-medium", action === g.key ? "border-brand-500 bg-brand-500" : "border-line bg-white hover:border-coal-300")}>
            {g.label}
          </Link>
        ))}
      </nav>
      {logs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-coal-500">Chưa có dòng nào.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white text-sm">
          {logs.map((l) => (
            <li key={l.id} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
              <time dateTime={l.created_at} className="text-coal-500">
                {fmt.format(new Date(l.created_at))}
              </time>
              <div className="min-w-0">
                <p>
                  <span className="font-medium">{LABELS[l.action] ?? l.action}</span> <span className="text-coal-500">· {l.actor_email || "hệ thống"}</span>
                </p>
                {l.detail && <p className="break-words text-coal-700">{l.detail}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
