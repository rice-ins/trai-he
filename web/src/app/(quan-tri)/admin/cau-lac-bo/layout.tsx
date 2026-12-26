/** Khung các trang quản trị CLB */
export default function ClubsAdminLayout({ children }: LayoutProps<"/admin/cau-lac-bo">) {
  return <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">{children}</div>;
}
