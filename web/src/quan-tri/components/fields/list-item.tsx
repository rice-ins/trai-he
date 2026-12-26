"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronRight, Trash2 } from "lucide-react";
import type { Field } from "@clb/shared/blueprints/types";
import { cn } from "@/quan-tri/lib/cn";
import { FieldRenderer } from "./field-renderer";
import { FieldsGroup } from "./fields-group";

type Props = {
  of: Field;
  value: unknown;
  label: string;
  onChange: (v: unknown) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  first: boolean;
  last: boolean;
};

/** 1 dòng của danh sách. Dòng chữ đơn → ô nhập ngay; dòng nhiều trường → gập/mở */
export function ListItem({ of, value, label, onChange, onRemove, onMove, first, last }: Props) {
  const [open, setOpen] = useState(false);
  const controls = (
    <div className="flex shrink-0 items-center">
      <IconBtn label="Lên" disabled={first} onClick={() => onMove(-1)}><ArrowUp className="size-3.5" /></IconBtn>
      <IconBtn label="Xuống" disabled={last} onClick={() => onMove(1)}><ArrowDown className="size-3.5" /></IconBtn>
      <IconBtn label="Xoá" onClick={onRemove} danger><Trash2 className="size-3.5" /></IconBtn>
    </div>
  );

  if (of.kind !== "object") {
    return (
      <li className="flex items-start gap-2">
        <div className="min-w-0 flex-1 [&>div>p:first-child]:sr-only">
          <FieldRenderer field={of} value={value} onChange={onChange} />
        </div>
        {controls}
      </li>
    );
  }

  return (
    <li className="rounded-lg border border-line bg-white">
      <div className="flex items-center gap-2 px-2 py-1.5">
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-sm">
          <ChevronRight className={cn("size-4 shrink-0 text-coal-500 transition-transform", open && "rotate-90")} />
          <span className="truncate">{label}</span>
        </button>
        {controls}
      </div>
      {open && (
        <div className="border-t border-line p-4">
          <FieldsGroup fields={of.fields} value={(value as Record<string, unknown>) ?? {}} onChange={onChange} />
        </div>
      )}
    </li>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn("grid size-7 place-items-center rounded-md text-coal-500 hover:bg-coal-100 disabled:opacity-30", danger && "hover:bg-red-50 hover:text-red-600")}
    >
      {children}
    </button>
  );
}
