import { cn } from "@/lib/utils/cn";

/**
 * Danh sách thẻ đáp ứng mọi màn hình:
 * - Điện thoại: dải ngang vuốt được (mỗi thẻ ~82% chiều rộng, dừng đúng mép thẻ)
 * - Từ tablet (sm) trở lên: lưới — số cột truyền qua `gridClassName`
 */
export function CardRail({ gridClassName, className, children }: { gridClassName: string; className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none]",
        "[&>*]:w-[82%] [&>*]:shrink-0 [&>*]:snap-start",
        "sm:mx-0 sm:grid sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 sm:[&>*]:w-auto",
        gridClassName,
        className,
      )}
    >
      {children}
    </div>
  );
}
