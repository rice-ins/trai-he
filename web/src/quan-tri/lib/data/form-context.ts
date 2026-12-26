import "server-only";
import type { Blueprint, Field, Option } from "@clb/shared/blueprints/types";
import { listEntries } from "./entries";
import type { Site } from "./types";

/** Các collection được trường "relation" nhắc tới (tìm đệ quy trong object / list) */
function relationTargets(fields: Record<string, Field>, out = new Set<string>()) {
  for (const f of Object.values(fields)) {
    if (f.kind === "relation") out.add(f.collection);
    if (f.kind === "object") relationTargets(f.fields, out);
    if (f.kind === "list") relationTargets({ x: f.of }, out);
  }
  return out;
}

/** Dữ liệu cho form: danh sách lựa chọn của các ô liên kết + địa chỉ landing (xem trước ảnh cũ) */
export async function buildFormCtx(site: Site, blueprint: Blueprint, fields: Record<string, Field>) {
  const relations: Record<string, Option[]> = {};
  for (const col of relationTargets(fields)) {
    const titleField = blueprint.collections[col]?.titleField ?? "name";
    relations[col] = (await listEntries(site.slug, col)).map((e) => ({ value: e.slug, label: String(e.data[titleField] ?? e.slug) }));
  }
  return { site: site.slug, siteUrl: (site.site_url.split(",")[0] ?? "").trim().replace(/\/$/, ""), relations };
}
