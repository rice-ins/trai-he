"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { api, attempt } from "@/quan-tri/lib/api";
import { CONTENT_TAG } from "@/lib/content/load-bundle";

/**
 * Sửa site mà chính web này đang hiển thị (SITE_SLUG) → làm mới nội dung ngay trong tiến trình,
 * không phụ thuộc link cập nhật / REVALIDATE_SECRET (API vẫn gọi link cập nhật).
 */
function refreshLanding(site: string) {
  if (site === (process.env.SITE_SLUG || "clb")) revalidateTag(CONTENT_TAG, { expire: 0 });
}

export type SaveResult = { ok: true; slug: string; synced: boolean; note?: string } | { ok: false; error: string };

const e = encodeURIComponent;
const entry = (site: string, collection: string, slug: string) => `/api/sites/${e(site)}/entries/${e(collection)}/${e(slug)}`;

/** Lưu 1 mục: API kiểm tra theo blueprint → ghi DB → báo trang web cập nhật */
export async function saveEntry(input: {
  site: string;
  section: string;
  slug: string; // "_" cho singleton
  originalSlug?: string; // khi đổi mã của mục đã có
  data: unknown;
  published?: boolean;
}): Promise<SaveResult> {
  const slug = input.slug.trim() || "_";
  const r = await attempt(() =>
    api<{ slug: string; synced: boolean; note: string }>(entry(input.site, input.section, slug), {
      method: "PUT",
      body: { data: input.data, published: input.published, originalSlug: input.originalSlug },
    }),
  );
  if (r.ok) {
    refreshLanding(input.site);
    revalidatePath(`/admin/${input.site}`, "layout");
  }
  return r;
}

export async function deleteEntry(site: string, collection: string, slug: string) {
  const r = await attempt(() => api(entry(site, collection, slug), { method: "DELETE" }));
  refreshLanding(site);
  revalidatePath(`/admin/${site}`, "layout");
  return r;
}

export async function setPublished(site: string, collection: string, slug: string, published: boolean) {
  await api(`${entry(site, collection, slug)}/published`, { method: "PATCH", body: { published } });
  refreshLanding(site);
  revalidatePath(`/admin/${site}`, "layout");
}

/** Lưu thứ tự mới sau khi kéo thả (danh sách slug theo thứ tự) */
export async function reorderEntries(site: string, collection: string, slugs: string[]) {
  await api(`/api/sites/${e(site)}/entries/${e(collection)}/reorder`, { method: "POST", body: { slugs } });
  refreshLanding(site);
  revalidatePath(`/admin/${site}`, "layout");
}
