"use client";

import type { Field } from "@clb/shared/blueprints/types";
import { FieldsGroup } from "./fields-group";

/** Nhóm trường có tiêu đề (vd: Chỉ số nhanh, Visa) */
export function ObjectField({ field, value, onChange }: { field: Extract<Field, { kind: "object" }>; value: unknown; onChange: (v: unknown) => void }) {
  const obj = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  return (
    <fieldset className="rounded-xl border border-line p-4">
      <legend className="px-1 text-sm font-semibold text-coal-900">{field.label}</legend>
      {field.description && <p className="mb-3 text-xs text-coal-500">{field.description}</p>}
      <FieldsGroup fields={field.fields} value={obj} onChange={onChange} />
    </fieldset>
  );
}
