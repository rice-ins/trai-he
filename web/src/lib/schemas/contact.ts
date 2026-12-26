import { z } from "zod";

/**
 * Form liên hệ — kiểm tra ở trình duyệt và lần nữa ở route /api/contact; API kiểm tra lần cuối theo blueprint.
 * Thông báo lỗi là mã (khoá trong từ điển contact.errors) để hiển thị đúng ngôn ngữ.
 */
export const contactSchema = z.object({
  fullName: z.string().trim().min(2, "fullName").max(120, "fullName"),
  email: z.string().trim().regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "email").max(200, "email"),
  phone: z.string().trim().regex(/^$|^[+\d][\d\s.-]{7,17}$/, "phone"),
  subject: z.string().trim().max(200, "tooLong"),
  message: z.string().trim().min(10, "message").max(3000, "tooLong"),
  /** ô bẫy bot: người thật không thấy nên luôn rỗng */
  website: z.string().max(0).optional(),
  /** mã lượt gửi: bấm 2 lần / mạng chập chờn không tạo 2 bản ghi */
  request_id: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
});
export type ContactInput = z.infer<typeof contactSchema>;
