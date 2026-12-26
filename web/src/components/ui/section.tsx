import { cn } from "@/lib/utils/cn";
import { Container } from "./container";

const tones = {
  paper: "bg-paper",
  sand: "bg-sand",
  brand: "bg-gold-500 text-coal-950", // khối nổi bật nền vàng
  riva: "bg-riva-600 text-white", // khối nổi bật nền xanh
} as const;

type Props = {
  id?: string;
  tone?: keyof typeof tones;
  className?: string;
  children: React.ReactNode;
};

/** Khung một section: id để neo menu, nền theo tone, khoảng cách dọc thống nhất */
export function Section({ id, tone = "paper", className, children }: Props) {
  return (
    <section id={id} className={cn("py-20 md:py-28", tones[tone], className)}>
      <Container>{children}</Container>
    </section>
  );
}
