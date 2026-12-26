/** Khung trang */
export default function Layout({ children }: LayoutProps<"/admin/thu-vien">) {
  return <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</div>;
}
