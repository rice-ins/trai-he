/** Khung các trang nhiệm vụ */
export default function TasksAdminLayout({ children }: LayoutProps<"/admin/nhiem-vu">) {
  return <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</div>;
}
