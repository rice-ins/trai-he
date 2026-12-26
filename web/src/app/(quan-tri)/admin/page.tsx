import Link from "next/link";
import { ArrowRight, ExternalLink, Globe, Users, type LucideIcon } from "lucide-react";
import { getShellNav } from "@/quan-tri/lib/shell-nav";
import { getMySites } from "@/quan-tri/lib/data/session";

export const metadata = { title: "Trang chủ" };

/** Trang chủ khu quản trị: lối vào từng module (các module nghiệp vụ thêm dần theo từng đợt) */
export default async function AdminHome() {
  const [nav, sites] = await Promise.all([getShellNav(), getMySites()]);
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()));
  const greeting = hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";

  return (
    <main className="mx-auto max-w-5xl space-y-10 p-4 sm:p-6 lg:p-10">
      <div>
        <h1 className="text-2xl font-semibold text-coal-900 sm:text-3xl">
          {greeting}, {nav.user.name.split("@")[0]}
        </h1>
        <p className="mt-1 text-coal-500">Chọn việc cần làm hôm nay.</p>
      </div>

      {nav.modules.length > 0 && (
        <Module title="Câu lạc bộ" description="Thông tin từng câu lạc bộ, mở / đóng đợt tuyển thành viên, tạm dừng hoặc mở thêm CLB.">
          <Card href="/admin/cau-lac-bo" icon={Users} title="Danh sách CLB" text="Tên, giới thiệu, lịch sinh hoạt, quyền lợi, trạng thái" />
        </Module>
      )}

      {sites.length > 0 && (
        <Module title="Website" description="Sửa chữ, ảnh, tin tức trên trang web (tiếng Việt và tiếng Anh). Bấm Lưu là trang web cập nhật ngay.">
          {sites.map((s) => (
            <Card
              key={s.id}
              href={`/admin/${s.slug}`}
              icon={Globe}
              title={s.name}
              text="Trang chủ, giới thiệu, đơn vị bảo trợ, tin tức, đối tác"
              extra={
                s.site_url && (
                  <a href={s.site_url.split(",")[0].trim()} target="_blank" rel="noopener noreferrer" className="relative z-10 inline-flex items-center gap-1 text-xs font-medium text-coal-500 hover:text-coal-900">
                    Xem trang web <ExternalLink className="size-3" aria-hidden />
                  </a>
                )
              }
            />
          ))}
        </Module>
      )}

      {nav.modules.length === 0 && sites.length === 0 && (
        <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-coal-500">Tài khoản chưa được giao việc nào trong khu quản trị. Nhờ Ban điều hành cấp vai trò cho bạn.</p>
      )}
    </main>
  );
}

function Module({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-coal-900">{title}</h2>
        <p className="text-sm text-coal-500">{description}</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">{children}</ul>
    </section>
  );
}

function Card({ href, icon: Icon, title, text, extra }: { href: string; icon: LucideIcon; title: string; text: string; extra?: React.ReactNode }) {
  return (
    <li className="group relative flex items-start gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:border-brand-500 hover:shadow-md">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <Link href={href} className="flex items-center justify-between gap-2 font-semibold text-coal-900 after:absolute after:inset-0 after:rounded-2xl">
          {title}
          <ArrowRight className="size-4 shrink-0 text-coal-500 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
        <p className="text-sm text-coal-500">{text}</p>
        {extra}
      </div>
    </li>
  );
}
