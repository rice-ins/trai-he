import { cn } from "@/quan-tri/lib/cn";

const variants = {
  primary: "bg-brand-500 text-coal-950 hover:bg-brand-400",
  dark: "bg-coal-900 text-white hover:bg-coal-700",
  outline: "border border-line bg-white text-coal-900 hover:border-coal-300",
  ghost: "text-coal-700 hover:bg-coal-100",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
} as const;

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; size?: "sm" | "md" };

/** Nút dùng chung trong trang quản trị */
export function Button({ variant = "primary", size = "md", className, ...rest }: Props) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        variants[variant],
        className,
      )}
      {...rest}
    />
  );
}
