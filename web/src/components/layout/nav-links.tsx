"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import type { NavLink } from "@/lib/nav";
import { cn } from "@/lib/utils/cn";

const isActive = (path: string, href: string) => (href.split("/").length <= 2 ? path === href : path === href || path.startsWith(`${href}/`));

/** Menu ngang trên máy tính */
export function DesktopNav({ links }: { links: NavLink[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Menu" className="hidden items-center gap-0.5 min-[1340px]:flex">
      {links.map((l) => {
        const active = isActive(path, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn("rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors", active ? "bg-sand text-coal-950" : "text-coal-700 hover:text-coal-950")}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Điện thoại / tablet: nút mở ngăn menu phủ dưới thanh đầu trang */
export function MobileNav({ links, labels, children }: { links: NavLink[]; labels: { open: string; close: string; menu: string }; children?: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="min-[1340px]:hidden">
      <button
        type="button"
        aria-label={open ? labels.close : labels.open}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((v) => !v)}
        className="grid size-10 place-items-center rounded-full border border-line text-coal-900 hover:bg-sand"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
      </button>
      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-white">
          <nav aria-label={labels.menu} className="mx-auto max-w-7xl px-5 py-4 sm:px-8">
            <ul className="divide-y divide-line">
              {links.map((l) => {
                const active = isActive(path, l.href);
                return (
                  <li key={l.href}>
                    <Link href={l.href} aria-current={active ? "page" : undefined} className={cn("block py-4 text-lg font-medium", active ? "text-gold-600" : "text-coal-900")}>
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            {children && <div className="mt-6 flex items-center justify-between gap-3">{children}</div>}
          </nav>
        </div>
      )}
    </div>
  );
}
