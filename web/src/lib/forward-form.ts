import "server-only";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { demoMode } from "@/lib/demo/mode";
import { backendUrl, siteSlug } from "@/lib/public-api";

/**
 * Nhận 1 form công khai, kiểm tra rồi chuyển cho API lưu. API không nhận được thì trả lỗi thật (không báo thành công giả).
 * Trả { ok } hoặc { ok: false, code } với code là khoá trong từ điển lỗi của form đó.
 */
export async function forwardForm(req: Request, form: string, schema: ZodType) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, code: parsed.error.issues[0]?.message ?? "server" }, { status: 400 });

  if (demoMode()) return NextResponse.json({ ok: false, code: "demo" }, { status: 503 });

  const ip = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "";
  try {
    const res = await fetch(`${backendUrl()}/api/v1/sites/${siteSlug()}/forms/${form}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        // API chỉ tin IP khách khi kèm đúng khoá → giới hạn tần suất tính theo từng khách
        ...(process.env.REVALIDATE_SECRET && { "x-site-secret": process.env.REVALIDATE_SECRET }),
        ...(ip && { "x-client-ip": ip }),
      },
      body: JSON.stringify(parsed.data),
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
    if (res.ok) return NextResponse.json({ ok: true });
    return NextResponse.json({ ok: false, code: res.status === 429 ? "rate" : "server" }, { status: res.status === 429 ? 429 : 502 });
  } catch {
    return NextResponse.json({ ok: false, code: "server" }, { status: 502 });
  }
}
