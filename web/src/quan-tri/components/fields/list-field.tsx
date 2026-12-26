"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { plainText } from "@clb/shared/blueprints/builders";
import type { Field } from "@clb/shared/blueprints/types";
import { emptyValue } from "@clb/shared/blueprints/to-zod";
import { Button } from "@/quan-tri/components/ui/button";
import { FieldShell } from "./field-shell";
import { ListItem } from "./list-item";

const PAGE = 50; // danh sách dài (vd 1.300 trường) chỉ hiện từng trang

/** Danh sách nhiều dòng: thêm, xoá, đổi thứ tự; danh sách dài có ô tìm và phân trang */
export function ListField({ field, value, onChange }: { field: Extract<Field, { kind: "list" }>; value: unknown; onChange: (v: unknown[]) => void }) {
  const items = Array.isArray(value) ? value : [];
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const labelOf = (item: unknown, i: number) => {
    if (field.itemLabel && item && typeof item === "object") {
      const v = (item as Record<string, unknown>)[field.itemLabel];
      const text = plainText(v); // nhãn song ngữ { vi, en } → bản tiếng Việt
      if (text) return text;
    }
    return typeof item === "string" && item ? item : `Dòng ${i + 1}`;
  };

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () => items.map((item, i) => ({ item, i })).filter(({ item, i }) => !q || labelOf(item, i).toLowerCase().includes(q)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, q],
  );

  const update = (i: number, v: unknown) => onChange(items.map((x, k) => (k === i ? v : x)));
  const remove = (i: number) => onChange(items.filter((_, k) => k !== i));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <FieldShell label={`${field.label} (${items.length})`} description={field.description}>
      {items.length > 20 && (
        <input className="field mb-2" placeholder="Tìm trong danh sách…" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} />
      )}
      <ul className="space-y-1.5">
        {visible.slice(0, limit).map(({ item, i }) => (
          <ListItem
            key={i}
            of={field.of}
            value={item}
            label={labelOf(item, i)}
            onChange={(v) => update(i, v)}
            onRemove={() => remove(i)}
            onMove={(d) => move(i, d)}
            first={i === 0}
            last={i === items.length - 1}
          />
        ))}
      </ul>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, emptyValue(field.of)])}>
          <Plus className="size-3.5" /> Thêm dòng
        </Button>
        {visible.length > limit && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
            Xem thêm ({visible.length - limit})
          </Button>
        )}
      </div>
    </FieldShell>
  );
}
