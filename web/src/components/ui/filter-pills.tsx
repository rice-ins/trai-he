"use client";

import { cn } from "@/lib/utils/cn";

type Option = { value: string; label: string; count?: number };

/** Nhóm nút lọc dạng viên thuốc — dùng cho lọc CLB, tin tức, tài liệu */
export function FilterPills({
  options,
  value,
  onChange,
  label,
}: {
  options: Option[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              active
                ? "border-gold-500 bg-gold-500 text-coal-950"
                : "border-line bg-white text-coal-800 hover:border-coal-300",
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={cn("-ml-0.5 text-xs", active ? "text-coal-900/70" : "text-muted")}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
