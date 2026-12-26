"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, CalendarDays, ChartColumn, FileCheck, Stamp, LibraryBig, ChevronDown, ExternalLink, FolderKanban, Globe, History, House, ListChecks, LogOut, Menu, Shapes, ShieldCheck, Users, X, type LucideIcon } from "lucide-react";
import type { IconName, NavItem, ShellNav, SiteNav } from "@/quan-tri/lib/shell-nav";
import { cn } from "@/quan-tri/lib/cn";
import { Logo } from "@/quan-tri/components/ui/logo";

const icons: Record<IconName, LucideIcon> = { home: House, globe: Globe, clubs: Shapes, members: Users, roles: ShieldCheck, history: History, projects: FolderKanban, tasks: ListChecks, riva: BadgeCheck, events: CalendarDays, library: LibraryBig, evidence: FileCheck, reports: ChartColumn, brand: Stamp };

const isActive = (path: string, i: NavItem) => (i.exact ? path === i.href : path === i.href || path.startsWith(`${i.href}/`));

/**
 * Khung chung khu quản trị: menu trái cố định (điện thoại: ngăn kéo) gồm
 * Trang chủ · các module nghiệp vụ (theo vai trò) · Website (mở ra các phần nội dung).
 */
export function ShellFrame({ nav, signOut, children }: { nav: ShellNav; signOut: () => Promise<void>; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]); // đổi trang → đóng ngăn kéo

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Link href="/admin">
          <Logo label="Quản trị" />
        </Link>
        <button type="button" aria-label="Đóng menu" className="grid size-9 place-items-center rounded-lg text-coal-500 hover:bg-coal-100 lg:hidden" onClick={() => setOpen(false)}>
          <X className="size-5" />
        </button>
      </div>

      <nav aria-label="Khu quản trị" className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        <ul>
          <Item item={{ href: "/admin", label: "Trang chủ", icon: "home", exact: true }} path={path} />
        </ul>

        {nav.modules.map((m) => (
          <Section key={m.title} title={m.title}>
            {m.items.map((i) => <Item key={i.href} item={i} path={path} />)}
          </Section>
        ))}

        {nav.sites.length > 0 && (
          <Section title="Website">
            {nav.sites.map((s) => <SiteItem key={s.slug} site={s} path={path} />)}
          </Section>
        )}
      </nav>

      <div className="flex items-center gap-3 border-t border-line px-5 py-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-600">
          {nav.user.name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-coal-900">{nav.user.name}</span>
          <span className="block text-xs text-coal-500">{nav.user.role}</span>
        </span>
        <form action={signOut}>
          <button aria-label="Đăng xuất" title="Đăng xuất" className="grid size-9 place-items-center rounded-lg text-coal-500 hover:bg-coal-100 hover:text-coal-900">
            <LogOut className="size-4" />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-svh bg-sand lg:pl-68 print:bg-white print:pl-0">
      {/* máy tính: menu cố định bên trái */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-68 border-r border-line bg-white lg:block print:hidden">{sidebar}</aside>

      {/* điện thoại: thanh trên + ngăn kéo */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-white px-4 lg:hidden print:hidden">
        <button type="button" aria-label="Mở menu" aria-expanded={open} className="grid size-9 place-items-center rounded-lg hover:bg-coal-100" onClick={() => setOpen(true)}>
          <Menu className="size-5" />
        </button>
        <Link href="/admin">
          <Logo label="Quản trị" />
        </Link>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Đóng menu" className="absolute inset-0 bg-coal-950/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-coal-500 uppercase">{title}</p>
      <ul className="space-y-0.5">{children}</ul>
    </div>
  );
}

function Item({ item, path }: { item: NavItem; path: string }) {
  const active = isActive(path, item);
  const Icon = item.icon && icons[item.icon];
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          active ? "bg-brand-100 font-semibold text-coal-950" : "text-coal-700 hover:bg-coal-100 hover:text-coal-900",
        )}
      >
        {Icon && <Icon className={cn("size-4.5 shrink-0", active ? "text-brand-600" : "text-coal-500")} aria-hidden />}
        {item.label}
      </Link>
    </li>
  );
}

/** Một landing page: bấm để mở danh sách các phần nội dung (tự mở khi đang ở trong site đó) */
function SiteItem({ site, path }: { site: SiteNav; path: string }) {
  const base = `/admin/${site.slug}`;
  const inside = path === base || path.startsWith(`${base}/`);
  const [open, setOpen] = useState(inside);
  useEffect(() => {
    if (inside) setOpen(true);
  }, [inside]);
  const Icon = icons[site.icon];

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
          inside ? "font-semibold text-coal-950" : "text-coal-700 hover:bg-coal-100 hover:text-coal-900",
        )}
      >
        <Icon className={cn("size-4.5 shrink-0", inside ? "text-brand-600" : "text-coal-500")} aria-hidden />
        <span className="min-w-0 flex-1 truncate">{site.name}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-coal-500 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="mt-1 mb-2 ml-5 space-y-3 border-l border-line pl-3">
          {site.groups.map((g) => (
            <div key={g.label}>
              {g.label !== "Tổng quan" && <p className="mb-0.5 px-2 pt-1 text-[11px] font-medium text-coal-500">{g.label}</p>}
              <ul>
                {g.items.map((i) => {
                  const active = isActive(path, i);
                  return (
                    <li key={i.href}>
                      <Link
                        href={i.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "block rounded-md px-2 py-1.5 text-sm transition-colors",
                          active ? "bg-brand-100 font-semibold text-coal-950" : "text-coal-700 hover:bg-coal-100 hover:text-coal-900",
                        )}
                      >
                        {i.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {site.url && (
            <a href={site.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-coal-500 hover:text-coal-900">
              Xem trang web <ExternalLink className="size-3" aria-hidden />
            </a>
          )}
        </div>
      )}
    </li>
  );
}
