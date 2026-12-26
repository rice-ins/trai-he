/** Khung các trang quản lý thành viên */
export default function MembersAdminLayout({ children }: LayoutProps<"/admin/thanh-vien">) {
  return <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</div>;
}
