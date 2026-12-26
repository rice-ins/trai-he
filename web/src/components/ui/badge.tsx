import { cn } from "@/lib/utils/cn";

const tones = {
  sand: "bg-sand text-coal-800",
  gold: "bg-gold-100 text-gold-600",
  navy: "bg-coal-100 text-coal-800",
  glass: "bg-white/10 text-white",
} as const;

/** Nhãn nhỏ dạng viên thuốc */
export function Badge({
  tone = "sand",
  className,
  children,
}: {
  tone?: keyof typeof tones;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}
