import { cn } from "@/lib/utils/cn";

/** Logo câu lạc bộ (đuốc và sách trong vòng tròn). Tên câu lạc bộ luôn đứng cạnh nên ảnh không cần mô tả riêng */
export function BrandMark({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.png" alt="" width={44} height={44} className={cn("size-11", className)} />;
}
