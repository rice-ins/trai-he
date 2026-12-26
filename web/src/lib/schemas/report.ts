import { z } from "zod";

/** Form báo cáo / yêu cầu dữ liệu — kiểm tra ở trình duyệt và ở route /api/report. Lỗi là mã trong từ điển report.errors */
export const reportSchema = z
  .object({
    kind: z.enum(["noi-dung", "du-lieu", "su-co"]),
    page: z.string().trim().max(500).default(""),
    email: z.string().trim().max(200, "email").regex(/^$|^[^@\s]+@[^@\s]+\.[^@\s]+$/, "email").default(""),
    message: z.string().trim().min(10, "message").max(3000, "message"),
    website: z.string().max(0).optional(),
    request_id: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  })
  // yêu cầu về dữ liệu cá nhân phải có email để xác minh và trả lời
  .refine((v) => v.kind !== "du-lieu" || v.email, { message: "email", path: ["email"] });
