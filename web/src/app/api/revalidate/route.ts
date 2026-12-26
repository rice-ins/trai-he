import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { CONTENT_TAG } from "@/lib/content/load-bundle";

/**
 * POST /api/revalidate — API gọi sau mỗi lần bấm Lưu.
 * Đúng khoá bí mật (REVALIDATE_SECRET) → đánh dấu nội dung cũ, lượt xem kế tiếp lấy bản mới.
 */
export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || req.headers.get("x-revalidate-secret") !== secret) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  revalidateTag(CONTENT_TAG, { expire: 0 });
  return NextResponse.json({ ok: true, revalidated: CONTENT_TAG });
}
