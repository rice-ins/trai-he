import { requireSite } from "@/quan-tri/lib/data/session";
import { api } from "@/quan-tri/lib/api";
import type { Submission } from "@/quan-tri/lib/data/types";

const cell = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;

/** Tải danh sách đăng ký dạng CSV (mở được bằng Excel, có BOM để giữ tiếng Việt) */
export async function GET(request: Request, { params }: RouteContext<"/admin/[site]/dang-ky/csv">) {
  const { site: slug } = await params;
  const sp = new URL(request.url).searchParams;
  const { site, blueprint } = await requireSite(slug);
  const rows = await api<Submission[]>(`/api/sites/${site.slug}/submissions`, { query: { form: sp.get("form"), status: sp.get("status") } });

  const keys = [...new Set(rows.flatMap((r) => Object.keys(r.data)))];
  const label = (k: string) => Object.values(blueprint.forms).find((f) => f.fields[k])?.fields[k].label ?? k;
  const lines = [
    ["Thời gian", "Loại form", "Trạng thái", ...keys.map(label)].map(cell).join(","),
    ...rows.map((r) =>
      [new Date(r.created_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }), blueprint.forms[r.form_type]?.label ?? r.form_type, r.status, ...keys.map((k) => r.data[k])]
        .map(cell)
        .join(","),
    ),
  ];
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="lien-he-${site.slug}-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
