import { forwardForm } from "@/lib/forward-form";
import { reportSchema } from "@/lib/schemas/report";

/** POST /api/report — báo cáo nội dung, sự cố, yêu cầu dữ liệu cá nhân */
export const POST = (req: Request) => forwardForm(req, "report", reportSchema);
