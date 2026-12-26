import { cn } from "@/lib/utils/cn";

const LOOKS = ["bg-riva-600 text-white", "bg-gold-500 text-coal-950", "bg-coal-900 text-gold-400", "bg-riva-300 text-coal-950", "bg-gold-100 text-coal-900"];

/** Bìa dựng bằng chữ cho sách, tài liệu chưa có ảnh bìa: màu cố định theo tên nên mỗi cuốn luôn giữ một màu */
export function BookCover({ title, author, className }: { title: string; author: string; className?: string }) {
  const look = LOOKS[[...title].reduce((s, c) => s + c.charCodeAt(0), 0) % LOOKS.length];
  return (
    <span aria-hidden className={cn("relative flex flex-col justify-between overflow-hidden rounded-r-lg rounded-l-sm p-3 pl-4 shadow-soft", look, className)}>
      <span className="absolute inset-y-0 left-0 w-1.5 bg-black/15" />
      <span className="line-clamp-4 font-display text-[0.8em] leading-tight font-semibold">{title}</span>
      <span className="line-clamp-2 text-[0.55em] leading-snug opacity-85">{author}</span>
    </span>
  );
}
