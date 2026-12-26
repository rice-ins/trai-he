import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/container";

type Crumb = { href?: string; label: string };

/** Đầu trang con: đường dẫn vị trí + tiêu đề + mô tả, nền navy thống nhất */
export function PageHero({ title, lead, crumbs, crumbLabel, children }: { title: string; lead?: string; crumbs: Crumb[]; crumbLabel: string; children?: React.ReactNode }) {
  return (
    <section className="bg-coal-900 text-white">
      <Container className="py-14 md:py-20">
        <nav aria-label={crumbLabel}>
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-coal-300">
            {crumbs.map((c, i) => (
              <li key={c.label} className="flex items-center gap-1.5">
                {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
                {c.href ? (
                  <Link href={c.href} className="hover:text-white">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="text-gold-400">
                    {c.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="mt-5 max-w-3xl text-4xl leading-tight font-semibold md:text-5xl">{title}</h1>
        {lead && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-coal-100">{lead}</p>}
        {children}
      </Container>
    </section>
  );
}
