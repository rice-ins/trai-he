/** Logo câu lạc bộ + tên khu (mặc định "Quản trị") */
export function Logo({ label = "Quản trị" }: { label?: string }) {
  return (
    <span className="flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="" width={36} height={36} className="size-9" />
      <span className="text-sm font-semibold text-coal-900">{label}</span>
    </span>
  );
}
