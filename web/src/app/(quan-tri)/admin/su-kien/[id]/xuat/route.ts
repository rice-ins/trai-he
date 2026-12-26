import { proxyDownload } from "@/quan-tri/lib/download";

/** Excel: danh sách đăng ký, điểm danh, khảo sát của 1 sự kiện */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return proxyDownload(`/api/events/${encodeURIComponent((await params).id)}/export.xlsx`);
}
