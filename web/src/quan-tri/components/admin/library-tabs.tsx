import Link from "next/link";
import { cn } from "@/quan-tri/lib/cn";

/** Chuyển giữa 3 phần của Thư viện mở */
export function LibraryTabs({ current }: { current: "sach" | "muon-tra" | "danh-gia" }) {
  const tabs = [["sach", "/admin/thu-vien", "Sách & tài liệu"], ["muon-tra", "/admin/thu-vien/muon-tra", "Mượn trả"], ["danh-gia", "/admin/thu-vien/danh-gia", "Đánh giá"]] as const;
  return (
    <nav aria-label="Thư viện mở" className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map(([key, href, label]) => (
        <Link key={key} href={href} aria-current={key === current ? "page" : undefined} className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-semibold whitespace-nowrap", key === current ? "border-brand-500 text-coal-900" : "border-transparent text-coal-500 hover:text-coal-900")}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** Dãy lọc trạng thái bằng link */
export function StatusLinks({ base, current, options }: { base: string; current: string; options: [string, string][] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([value, label]) => (
        <Link key={value} href={value ? `${base}?trang-thai=${value}` : base} className={cn("rounded-full border px-3 py-1 text-sm", current === value ? "border-coal-900 bg-coal-900 text-white" : "border-line bg-white hover:border-coal-300")}>
          {label}
        </Link>
      ))}
    </div>
  );
}
