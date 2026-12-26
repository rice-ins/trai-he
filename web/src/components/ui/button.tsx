import Link from "next/link";
import { cn } from "@/lib/utils/cn";

const variants = {
  primary: "bg-gold-500 text-coal-950 hover:bg-gold-400 shadow-[0_8px_20px_-8px_rgb(253_185_19/0.7)]",
  dark: "bg-coal-900 text-white hover:bg-coal-800",
  outline: "border border-coal-900/15 text-coal-900 hover:border-coal-900/40 hover:bg-white",
  ghostLight: "border border-white/25 text-white hover:bg-white/10",
} as const;

const sizes = {
  md: "h-11 px-5 text-sm",
  lg: "h-13 px-7 text-base",
} as const;

type CommonProps = {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
  children: React.ReactNode;
};

type ButtonProps = CommonProps &
  ({ href: string; external?: boolean } | ({ href?: undefined } & React.ButtonHTMLAttributes<HTMLButtonElement>));

/** Nút dùng chung — có href thì render thành link, không thì là <button> */
export function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", className, children } = props;
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60",
    variants[variant],
    sizes[size],
    className,
  );

  if (props.href !== undefined) {
    return props.external ? (
      <a href={props.href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
      </a>
    ) : (
      <Link href={props.href} className={classes}>
        {children}
      </Link>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { variant: _v, size: _s, className: _c, children: _ch, href: _h, ...rest } = props;
  return (
    <button className={classes} {...rest}>
      {children}
    </button>
  );
}
