"use client";

import type { Field } from "@clb/shared/blueprints/types";

export function CheckboxField({ field, value, onChange }: { field: Extract<Field, { kind: "checkbox" }>; value: unknown; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5">
      <input type="checkbox" className="mt-0.5 size-4 accent-brand-500" checked={(value ?? field.defaultValue) === true} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="text-sm font-medium text-coal-900">{field.label}</span>
        {field.description && <span className="block text-xs text-coal-500">{field.description}</span>}
      </span>
    </label>
  );
}
