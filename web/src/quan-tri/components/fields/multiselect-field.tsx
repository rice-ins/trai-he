"use client";

import type { Field, Option } from "@clb/shared/blueprints/types";
import { cn } from "@/quan-tri/lib/cn";
import { FieldShell } from "./field-shell";
import { useFormCtx } from "./form-context";

type F = Extract<Field, { kind: "multiselect" }> | Extract<Field, { kind: "relation" }>;

/** Chọn nhiều giá trị: bấm vào chip để bật/tắt */
export function MultiselectField({ field, value, onChange }: { field: F; value: unknown; onChange: (v: string[]) => void }) {
  const { relations } = useFormCtx();
  const options: Option[] = field.kind === "multiselect" ? field.options : relations[field.collection] ?? [];
  const selected = Array.isArray(value) ? (value as string[]) : [];
  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);
  return (
    <FieldShell label={field.label} description={field.description}>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            type="button"
            key={o.value}
            onClick={() => toggle(o.value)}
            aria-pressed={selected.includes(o.value)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              selected.includes(o.value) ? "border-brand-500 bg-brand-500 text-coal-950" : "border-line bg-white text-coal-700 hover:border-coal-300",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </FieldShell>
  );
}
