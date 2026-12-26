import { cn } from "@/lib/utils/cn";

/** Dấu hiệu thương hiệu tạm (ngọn đuốc cách điệu) — thay bằng logo chính thức khi có */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn("size-9", className)}>
      <rect width="40" height="40" rx="10" className="fill-coal-900" />
      <path d="M20 7c4 4.5 6 7.6 6 10.6a6 6 0 0 1-12 0c0-1.7.7-3.2 1.9-4.6.3 1.6 1 2.6 2 3.1C17.600 13 18.400 10 20 7Z" className="fill-gold-500" />
      <path d="M16.500 25h7l-1.200 8h-4.600l-1.200-8Z" className="fill-white" />
    </svg>
  );
}
