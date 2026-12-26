import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/container";

type Crumb = { href?: string; label: string };

/** Đầu trang con: đường dẫn vị trí + tiêu đề + mô tả, nền chuyển từ xanh trời sang nắng vàng, hoặc ảnh phủ sáng nếu có `image` */
export function PageHero({ title, lead, crumbs, crumbLabel, image, children }: { image?: string; title: string; lead?: string; crumbs: Crumb[]; crumbLabel: string; children?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-hero-from to-hero-to text-coal-950">
      {image && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-hero-from via-hero-from/90 to-hero-from/30" />
        </>
      )}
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
