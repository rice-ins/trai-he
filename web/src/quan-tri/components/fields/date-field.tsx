"use client";

import type { Field } from "@clb/shared/blueprints/types";
import { FieldShell } from "./field-shell";

export function DateField({ field, value, onChange }: { field: Extract<Field, { kind: "date" }>; value: unknown; onChange: (v: string) => void }) {
  return (
    <FieldShell label={field.label} description={field.description}>
      <input className="field max-w-48" type="date" value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)} />
    </FieldShell>
  );
}
