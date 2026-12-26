"use client";

import type { Field } from "@clb/shared/blueprints/types";
import { FieldShell } from "./field-shell";

export function NumberField({ field, value, onChange }: { field: Extract<Field, { kind: "number" }>; value: unknown; onChange: (v: number) => void }) {
  return (
    <FieldShell label={field.label} description={field.description}>
      <input
        className="field max-w-40"
        type="number"
        step={field.integer ? 1 : "any"}
        value={typeof value === "number" ? value : ""}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
      />
    </FieldShell>
  );
}
