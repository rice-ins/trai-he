import { requireSite } from "@/quan-tri/lib/data/session";

/** Trang con của 1 landing page (menu các phần nội dung nằm ở menu trái chung) */
export default async function SiteLayout({ children, params }: LayoutProps<"/admin/[site]">) {
  await requireSite((await params).site); // không có quyền → 404
  return <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">{children}</div>;
}
