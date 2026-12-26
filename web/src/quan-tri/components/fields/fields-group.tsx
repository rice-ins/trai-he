"use client";

import type { Fields } from "@clb/shared/blueprints/types";
import { FieldRenderer } from "./field-renderer";

/** Một nhóm trường (cấp gốc của mục, hoặc bên trong ô object / dòng của danh sách) */
export function FieldsGroup({ fields, value, onChange }: { fields: Fields; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void }) {
  return (
    <div className="space-y-5">
      {Object.entries(fields).map(([key, field]) => (
        <FieldRenderer key={key} field={field} value={value[key]} onChange={(v) => onChange({ ...value, [key]: v })} />
      ))}
    </div>
  );
}
