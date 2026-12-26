import { cookies } from "next/headers";
import { apiUrl, SESSION_COOKIE } from "@/quan-tri/lib/api";

/** Tải file Excel danh sách thành viên: chuyển tiếp sang API kèm phiên đăng nhập, giữ nguyên bộ lọc */
export async function GET(request: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return new Response("Chưa đăng nhập", { status: 401 });
  const res = await fetch(`${apiUrl()}/api/members/export.xlsx${new URL(request.url).search}`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) return new Response("Không xuất được danh sách", { status: res.status });
  return new Response(res.body, {
    headers: {
      "content-type": res.headers.get("content-type") ?? "application/octet-stream",
      "content-disposition": res.headers.get("content-disposition") ?? 'attachment; filename="thanh-vien.xlsx"',
      "cache-control": "private, no-store",
    },
  });
}
