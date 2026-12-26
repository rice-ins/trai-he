/** Khung trang */
export default function Layout({ children }: LayoutProps<"/admin/minh-chung">) {
  return <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">{children}</div>;
}
