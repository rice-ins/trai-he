import { cn } from "@/lib/utils/cn";

/** Khung căn giữa nội dung, chiều rộng tối đa thống nhất toàn trang */
export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-5 sm:px-8", className)}>{children}</div>;
}
