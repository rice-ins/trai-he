import { redirect } from "next/navigation";
import { AdminShell } from "@/quan-tri/components/shell/admin-shell";
import { getMySites, requireUser } from "@/quan-tri/lib/data/session";

/**
 * Khu quản trị: menu trái chung (Trang chủ · module nghiệp vụ · Website).
 * Tài khoản chỉ là thành viên (không có vai trò quản trị, không sửa nội dung web) được đưa về khu thành viên —
 * đây là điều hướng cho gọn; quyền xem dữ liệu vẫn do API quyết định.
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const [{ user }, sites] = await Promise.all([requireUser(), getMySites()]);
  if (!user.staff && sites.length === 0) redirect("/vi/tai-khoan");
  return <AdminShell>{children}</AdminShell>;
}
