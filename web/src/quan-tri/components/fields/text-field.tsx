"use client";

import type { Field } from "@clb/shared/blueprints/types";
import { FieldShell } from "./field-shell";

type F = Extract<Field, { kind: "text" | "url" }>;

/** Ô chữ 1 dòng / nhiều dòng / link */
export function TextField({ field, value, onChange }: { field: F; value: unknown; onChange: (v: string) => void }) {
  const v = typeof value === "string" ? value : "";
  const multiline = field.kind === "text" && field.multiline;
  return (
    <FieldShell label={field.label} description={field.description}>
      {multiline ? (
        <textarea className="field min-h-24" value={v} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="field" type={field.kind === "url" ? "url" : "text"} value={v} onChange={(e) => onChange(e.target.value)} />
      )}
    </FieldShell>
  );
}
