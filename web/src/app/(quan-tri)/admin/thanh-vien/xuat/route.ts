import { proxyDownload } from "@/quan-tri/lib/download";

/** Tải file Excel danh sách thành viên, giữ nguyên bộ lọc đang xem */
export const GET = (request: Request) => proxyDownload(`/api/members/export.xlsx${new URL(request.url).search}`);
