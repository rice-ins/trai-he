import "server-only";
import { publicGet, siteSlug } from "@/lib/public-api";

/** Toàn bộ nội dung ĐÃ XUẤT BẢN của website: { singletons, collections }. Chưa có → rỗng, trang dùng chữ mặc định */
export type ContentBundle = { singletons: Record<string, Record<string, unknown>>; collections: Record<string, (Record<string, unknown> & { slug: string })[]> };

export async function loadBundle(): Promise<ContentBundle> {
  const data = await publicGet<Partial<ContentBundle>>(`/api/v1/sites/${siteSlug()}/content`, {});
  return { singletons: data.singletons ?? {}, collections: data.collections ?? {} };
}
