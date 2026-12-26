import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, CalendarDays, ChartColumn, FileCheck, Stamp, LibraryBig, ExternalLink, FolderKanban, Globe, History, ListChecks, Shapes, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { apiMaybe } from "@/quan-tri/lib/api";
import { getShellNav, managesMembers } from "@/quan-tri/lib/shell-nav";
import { getMySites, requireUser } from "@/quan-tri/lib/data/session";

export const metadata = { title: "Trang chủ" };

type Dashboard = { members: boolean; events: { upcoming: number; pending: number }; evidence: number; projects: { running: number; overdue: number; board_review: number; riva_pending: number; reporting: number }; all: boolean; total_members: number; active_members: number; new_members: number; pending: number; by_club: { id: string; name: string; club_code: string; active: number; pending: number }[] };
const CARDS: Record<string, { icon: LucideIcon; text: string }> = {
  "/admin/thanh-vien": { icon: Users, text: "Tìm, lọc, duyệt yêu cầu tham gia, xuất Excel" },
  "/admin/cau-lac-bo": { icon: Shapes, text: "Thông tin từng CLB, mở / đóng đợt tuyển, tạm dừng" },
  "/admin/du-an": { icon: FolderKanban, text: "Đề xuất, xem xét, triển khai, báo cáo và nghiệm thu" },
  "/admin/nhiem-vu": { icon: ListChecks, text: "Giao việc, theo dõi hạn, xác nhận sản phẩm" },
  "/admin/su-kien": { icon: CalendarDays, text: "Tạo, duyệt, đăng ký, điểm danh QR, khảo sát" },
  "/admin/thu-vien": { icon: LibraryBig, text: "Sách, tài liệu, mượn trả, duyệt đánh giá" },
  "/admin/minh-chung": { icon: FileCheck, text: "Kiểm tra, xác nhận nội dung và minh chứng của thành viên" },
  "/admin/bao-cao": { icon: ChartColumn, text: "Thống kê theo kỳ và CLB, xuất Excel hoặc PDF" },
  "/admin/riva": { icon: BadgeCheck, text: "Hồ sơ bảo trợ, danh sách cố vấn chuyên môn" },
  "/admin/riva/nhan-dien": { icon: Stamp, text: "Xin và duyệt việc dùng tên, logo RIVA" },
  "/admin/du-an?riva=pending": { icon: BadgeCheck, text: "Dự án và kế hoạch được gửi RIVA xem xét" },
  "/admin/phan-quyen": { icon: ShieldCheck, text: "Ban chủ nhiệm, cố vấn, vai trò toàn hệ thống" },
  "/admin/nhat-ky": { icon: History, text: "Đăng nhập, phê duyệt, thay đổi quyền" },
};

/** Dashboard quản trị (UI15): số liệu trong phạm vi của mình + lối vào từng phần việc */
export default async function AdminHome() {
  const [{ user }, nav, sites] = await Promise.all([requireUser(), getShellNav(), getMySites()]);
  // tài khoản thành viên (không có vai trò quản trị, không sửa nội dung web) → khu thành viên
  if (!user.staff && sites.length === 0) redirect("/vi/tai-khoan");
  const all = user.staff ? await apiMaybe<Dashboard>("/api/admin/dashboard") : null;
  const stats = all?.members && managesMembers(user) ? all : null;
  const pj = all?.projects;
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()));
  const greeting = hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";
  const items = nav.modules.flatMap((m) => m.items);

  return (
    <main className="mx-auto max-w-5xl space-y-10 p-4 sm:p-6 lg:p-10">
      <div>
        <h1 className="text-2xl font-semibold text-coal-900 sm:text-3xl">
          {greeting}, {nav.user.name.split("@")[0]}
        </h1>
        <p className="mt-1 text-coal-500">{nav.user.role}</p>
      </div>

      {stats && (
        <section className="space-y-4">
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label={stats.all ? "Tổng số thành viên" : "Thành viên đang hoạt động"} value={stats.total_members} />
            <Stat label="Thành viên mới (30 ngày)" value={stats.new_members} />
            <Stat label="Đang hoạt động trong CLB" value={stats.active_members} />
            <Stat label="Yêu cầu chờ duyệt" value={stats.pending} href={stats.pending ? "/admin/thanh-vien?trang-thai=pending" : undefined} highlight={stats.pending > 0} />
          </dl>
          <div className="rounded-2xl border border-line bg-white p-5">
            <h2 className="font-semibold text-coal-900">Thành viên theo câu lạc bộ</h2>
            <ul className="mt-3 divide-y divide-line text-sm">
              {stats.by_club.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                  <Link href={`/admin/thanh-vien?clb=${c.id}`} className="min-w-0 truncate font-medium hover:underline">
                    {c.name}
                  </Link>
                  <span className="shrink-0 text-coal-500">
                    <span className="font-semibold text-coal-900">{c.active}</span> đang hoạt động
                    {c.pending > 0 && <span className="ml-3 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-coal-900">{c.pending} chờ duyệt</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {pj && (
        <section className="space-y-3">
          <h2 className="font-semibold text-coal-900">Dự án và kế hoạch</h2>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Stat label="Đang triển khai" value={pj.running} href="/admin/du-an?trang-thai=running" />
            <Stat label="Quá hạn" value={pj.overdue} href={pj.overdue ? "/admin/du-an?qua-han=1" : undefined} highlight={pj.overdue > 0} />
            <Stat label="Chờ Ban điều hành xem xét" value={pj.board_review} href={pj.board_review ? "/admin/du-an?trang-thai=board_review" : undefined} highlight={pj.board_review > 0 && !!user.cms} />
            <Stat label="Chờ RIVA xem xét" value={pj.riva_pending} href={pj.riva_pending ? "/admin/du-an?riva=pending" : undefined} />
            <Stat label="Chờ nghiệm thu" value={pj.reporting} href={pj.reporting ? "/admin/du-an?trang-thai=reporting" : undefined} />
          </dl>
        </section>
      )}

      {all && (all.members || user.owns_events) && (
        <section className="space-y-3">
          <h2 className="font-semibold text-coal-900">Sự kiện và hồ sơ năng lực</h2>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Stat label="Sự kiện sắp và đang diễn ra" value={all.events.upcoming} href="/admin/su-kien" />
            <Stat label="Sự kiện chờ duyệt" value={all.events.pending} href={all.events.pending ? "/admin/su-kien?trang-thai=pending" : undefined} highlight={all.events.pending > 0 && !!user.cms} />
            <Stat label="Hồ sơ, minh chứng chờ xác nhận" value={all.evidence} href={all.evidence ? "/admin/minh-chung" : undefined} highlight={all.evidence > 0} />
          </dl>
        </section>
      )}

      {items.length > 0 && (
        <Module title="Việc cần làm" description="Bấm vào từng phần để xem và xử lý.">
          {items.filter((i) => CARDS[i.href]).map((i) => (
            <Card key={i.href} href={i.href} icon={CARDS[i.href].icon} title={i.label} text={CARDS[i.href].text} />
          ))}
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

      {items.length === 0 && sites.length === 0 && (
        <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-coal-500">Vai trò của bạn chưa có phần việc nào trong khu quản trị ở giai đoạn này.</p>
      )}
    </main>
  );
}

function Stat({ label, value, href, highlight }: { label: string; value: number; href?: string; highlight?: boolean }) {
  const body = (
    <>
      <dd className="text-3xl font-semibold text-coal-900">{value.toLocaleString("vi-VN")}</dd>
      <dt className="mt-1 text-sm text-coal-500">{label}</dt>
    </>
  );
  const cls = `flex flex-col-reverse rounded-2xl border p-5 ${highlight ? "border-brand-500 bg-brand-50" : "border-line bg-white"}`;
  return href ? (
    <Link href={href} className={`${cls} hover:bg-brand-100`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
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
