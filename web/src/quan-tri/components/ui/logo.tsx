/** Logo chữ (thay bằng ảnh khi có logo chính thức) + tên khu (mặc định "Quản trị") */
export function Logo({ label = "Quản trị" }: { label?: string }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-coal-900 text-sm font-bold text-gold-500">LU</span>
      <span className="text-sm font-semibold text-coal-900">{label}</span>
    </span>
  );
}
