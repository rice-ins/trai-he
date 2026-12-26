/** Khung các trang dự án và kế hoạch */
export default function ProjectsAdminLayout({ children }: LayoutProps<"/admin/du-an">) {
  return <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</div>;
}
