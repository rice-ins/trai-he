import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/container";

type Crumb = { href?: string; label: string };

/** Đầu trang con: đường dẫn vị trí + tiêu đề + mô tả, nền vàng nhạt chuyển sắc như trang du học */
export function PageHero({ title, lead, crumbs, crumbLabel, children }: { title: string; lead?: string; crumbs: Crumb[]; crumbLabel: string; children?: React.ReactNode }) {
  return (
    <section className="bg-gradient-to-br from-hero-from to-hero-to text-coal-950">
      <Container className="py-14 md:py-20">
        <nav aria-label={crumbLabel}>
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-coal-700">
            {crumbs.map((c, i) => (
              <li key={c.label} className="flex items-center gap-1.5">
                {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
                {c.href ? (
                  <Link href={c.href} className="hover:text-coal-950 hover:underline">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="font-semibold text-coal-950">
                    {c.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="mt-5 max-w-3xl text-4xl leading-tight font-semibold md:text-5xl">{title}</h1>
        {lead && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-coal-800">{lead}</p>}
        {/* nhãn trạng thái trong đầu trang dùng nền trắng để nổi trên nền vàng */}
        {children && <div className="[&_span.rounded-full]:bg-white">{children}</div>}
      </Container>
    </section>
  );
}
