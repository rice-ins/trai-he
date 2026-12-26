import "server-only";
import { cookies } from "next/headers";
import { apiUrl, SESSION_COOKIE } from "@/quan-tri/lib/api";

/** Chuyển tiếp 1 file xuất (Excel) từ API về trình duyệt kèm phiên đăng nhập. API kiểm tra quyền */
export async function proxyDownload(path: string) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return new Response("Chưa đăng nhập", { status: 401 });
  const res = await fetch(apiUrl() + path, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) return new Response("Không xuất được dữ liệu", { status: res.status });
  return new Response(res.body, {
    headers: {
      "content-type": res.headers.get("content-type") ?? "application/octet-stream",
      "content-disposition": res.headers.get("content-disposition") ?? "attachment",
      "cache-control": "private, no-store",
    },
  });
}
