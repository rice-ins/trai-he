import "server-only";

/**
 * Toàn bộ nội dung ĐÃ XUẤT BẢN của website, lấy từ API: { singletons, collections }.
 * Kết quả được nhớ lại (tag "content"); API gọi /api/revalidate sau mỗi lần bấm Lưu để làm mới.
 * API chưa chạy / chưa cấu hình → trả rỗng, trang vẫn hiển thị bằng chữ mặc định.
 */
export const CONTENT_TAG = "content";

export type ContentBundle = { singletons: Record<string, Record<string, unknown>>; collections: Record<string, (Record<string, unknown> & { slug: string })[]> };

const EMPTY: ContentBundle = { singletons: {}, collections: {} };

export const backendUrl = () => (process.env.BACKEND_URL || "http://localhost:4000").replace(/\/$/, "");
export const siteSlug = () => process.env.SITE_SLUG || "clb";

export async function loadBundle(): Promise<ContentBundle> {
  try {
    const res = await fetch(`${backendUrl()}/api/v1/sites/${siteSlug()}/content`, { next: { tags: [CONTENT_TAG], revalidate: 3600 } });
    if (!res.ok) return EMPTY;
    const data = (await res.json()) as Partial<ContentBundle>;
    return { singletons: data.singletons ?? {}, collections: data.collections ?? {} };
  } catch {
    return EMPTY;
  }
}
