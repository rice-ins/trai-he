"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff } from "lucide-react";
import { reorderEntries, setPublished } from "@/app/(quan-tri)/admin/[site]/actions";
import { cn } from "@/quan-tri/lib/cn";

export type Row = { slug: string; title: string; extra: string[]; published: boolean; updated: string };

/** Bảng mục của 1 collection: tìm kiếm, đổi thứ tự, ẩn/hiện trên trang web */
export function CollectionTable({ site, collection, rows, columns }: { site: string; collection: string; rows: Row[]; columns: string[] }) {
  const [list, setList] = useState(rows);
  const [q, setQ] = useState("");
  const [, start] = useTransition();
  const visible = useMemo(() => list.filter((r) => !q || `${r.title} ${r.slug}`.toLowerCase().includes(q.toLowerCase())), [list, q]);

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    setList(next);
    start(() => reorderEntries(site, collection, next.map((r) => r.slug)));
  };
  const toggle = (r: Row) => {
    setList((l) => l.map((x) => (x.slug === r.slug ? { ...x, published: !x.published } : x)));
    start(() => setPublished(site, collection, r.slug, !r.published));
  };

  return (
    <div className="space-y-3">
      <input className="field max-w-sm" placeholder="Tìm…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-sm">
          <thead className="bg-coal-100/60 text-left text-xs text-coal-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">Tên</th>
              {columns.map((c) => <th key={c} className="px-4 py-2.5 font-medium">{c}</th>)}
              <th className="px-4 py-2.5 font-medium">Cập nhật</th>
              <th className="w-28 px-2 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const i = list.indexOf(r);
              return (
                <tr key={r.slug} className={cn("border-t border-line", !r.published && "text-coal-300")}>
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/${site}/${collection}/${r.slug}`} className="font-medium hover:underline">{r.title || r.slug}</Link>
                    <span className="block text-xs text-coal-500">{r.slug}</span>
                  </td>
                  {r.extra.map((x, k) => <td key={k} className="px-4 py-2.5 text-coal-700">{x}</td>)}
                  <td className="px-4 py-2.5 text-xs whitespace-nowrap text-coal-500">{r.updated}</td>
                  <td className="px-2 py-2.5">
                    <div className="flex justify-end">
                      <Btn label={r.published ? "Đang hiện — bấm để ẩn" : "Đang ẩn — bấm để hiện"} onClick={() => toggle(r)}>
                        {r.published ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                      </Btn>
                      {!q && <Btn label="Lên" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp className="size-4" /></Btn>}
                      {!q && <Btn label="Xuống" onClick={() => move(i, 1)} disabled={i === list.length - 1}><ArrowDown className="size-4" /></Btn>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Btn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} disabled={disabled} onClick={onClick} className="grid size-8 place-items-center rounded-md text-coal-500 hover:bg-coal-100 disabled:opacity-30">
      {children}
    </button>
  );
}
