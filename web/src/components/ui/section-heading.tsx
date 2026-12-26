import { cn } from "@/lib/utils/cn";

type Props = {
  title: string;
  description?: string;
  align?: "left" | "center";
  dark?: boolean;
  /** đặt trên nền vàng → chữ tối */
  brand?: boolean;
  className?: string;
};

/** Tiêu đề section: tiêu đề serif + mô tả ngắn (không dùng dòng nhãn nhỏ phía trên — tiêu đề tự đứng được) */
export function SectionHeading({ title, description, align = "left", dark, brand, className }: Props) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      <h2 className={cn("text-3xl leading-tight font-semibold sm:text-4xl md:text-5xl", dark ? "text-white" : "text-coal-900")}>
        {title}
      </h2>
      {description && (
        <p className={cn("mt-4 text-lg leading-relaxed", dark ? "text-coal-100/80" : brand ? "text-coal-900/80" : "text-muted")}>{description}</p>
      )}
    </div>
  );
}
