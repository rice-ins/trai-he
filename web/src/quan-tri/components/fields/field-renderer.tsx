"use client";

import type { Field } from "@clb/shared/blueprints/types";
import { TextField } from "./text-field";
import { NumberField } from "./number-field";
import { CheckboxField } from "./checkbox-field";
import { DateField } from "./date-field";
import { SelectField } from "./select-field";
import { MultiselectField } from "./multiselect-field";
import { UploadField } from "./upload-field";
import { ObjectField } from "./object-field";
import { ListField } from "./list-field";

/** Chọn đúng ô nhập theo kiểu trường trong blueprint */
export function FieldRenderer({ field, value, onChange }: { field: Field; value: unknown; onChange: (v: unknown) => void }) {
  switch (field.kind) {
    case "text":
    case "url":
      return <TextField field={field} value={value} onChange={onChange} />;
    case "number":
      return <NumberField field={field} value={value} onChange={onChange} />;
    case "checkbox":
      return <CheckboxField field={field} value={value} onChange={onChange} />;
    case "date":
      return <DateField field={field} value={value} onChange={onChange} />;
    case "select":
      return <SelectField field={field} value={value} onChange={onChange} />;
    case "multiselect":
      return <MultiselectField field={field} value={value} onChange={onChange} />;
    case "relation":
      return field.multiple ? (
        <MultiselectField field={field} value={value} onChange={onChange} />
      ) : (
        <SelectField field={field} value={value} onChange={onChange} />
      );
    case "image":
    case "file":
      return <UploadField field={field} value={value} onChange={onChange} />;
    case "object":
      return <ObjectField field={field} value={value} onChange={onChange} />;
    case "list":
      return <ListField field={field} value={value} onChange={onChange} />;
  }
}
