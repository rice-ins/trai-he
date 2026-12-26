import { AdminShell } from "@/quan-tri/components/shell/admin-shell";

/** Khu quản trị: menu trái chung (Trang chủ · module nghiệp vụ · Website) */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminShell>{children}</AdminShell>;
}
