"use client";

import { useState } from "react";
import { FilterPills } from "@/components/ui/filter-pills";

/**
 * Bộ lọc danh sách CLB (UI03). Thẻ CLB dựng sẵn ở server; ở đây chỉ ẩn / hiện theo lựa chọn
 * nên không cần gửi dữ liệu CLB xuống trình duyệt lần nữa.
 */
export function ClubBrowser({ items, labels }: { items: { id: string; recruiting: boolean; card: React.ReactNode }[]; labels: { all: string; recruiting: string; filter: string; noMatch: string } }) {
  const [filter, setFilter] = useState("all");
  const shown = items.filter((i) => filter === "all" || i.recruiting);
  return (
    <div>
      <FilterPills
        label={labels.filter}
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: labels.all, count: items.length },
          { value: "recruiting", label: labels.recruiting, count: items.filter((i) => i.recruiting).length },
        ]}
      />
      {shown.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line bg-white p-8 text-muted">{labels.noMatch}</p>
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((i) => i.card)}</ul>
      )}
    </div>
  );
}
