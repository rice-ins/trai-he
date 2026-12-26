"use client";

import type { Field, Option } from "@clb/shared/blueprints/types";
import { FieldShell } from "./field-shell";
import { useFormCtx } from "./form-context";

type F = Extract<Field, { kind: "select" }> | Extract<Field, { kind: "relation" }>;

/** Chọn 1 giá trị (danh sách cố định hoặc 1 mục của collection khác) */
export function SelectField({ field, value, onChange }: { field: F; value: unknown; onChange: (v: string) => void }) {
  const { relations } = useFormCtx();
  const options: Option[] = field.kind === "select" ? field.options : relations[field.collection] ?? [];
  return (
    <FieldShell label={field.label} description={field.description}>
      <select className="field" value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)}>
        {field.kind === "relation" && <option value="">— Không chọn —</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </FieldShell>
  );
}
