import { proxyDownload } from "@/quan-tri/lib/download";

/** Excel báo cáo, đúng kỳ và CLB đang xem */
export function GET(request: Request) {
  return proxyDownload(`/api/reports/export.xlsx${new URL(request.url).search}`);
}
