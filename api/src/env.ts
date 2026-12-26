import fs from "node:fs";

// Dùng chung file .env.local với Next.js (chạy từ thư mục gốc dự án)
for (const f of [".env.local", ".env"]) if (fs.existsSync(f)) process.loadEnvFile(f);

function need(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Thiếu biến môi trường ${name} (xem .env.example)`);
  return v;
}

export const env = {
  mongoUri: need("MONGODB_URI"),
  jwtSecret: need("JWT_SECRET"),
  // Render, Railway... đặt cổng qua PORT; chạy trên máy thì dùng API_PORT
  port: Number(process.env.API_PORT ?? process.env.PORT ?? 4000),
  /** Số proxy đứng trước API để lấy đúng IP khách: "loopback" (chạy trên máy), 1 (Render)… — xem expressjs.com/en/guide/behind-proxies.html */
  trustProxy: /^\d+$/.test(process.env.TRUST_PROXY ?? "") ? Number(process.env.TRUST_PROXY) : (process.env.TRUST_PROXY ?? "loopback"),
  /** Khoá chung giữa web (Next.js) và API: web gửi kèm x-web-secret thì API mới tin x-client-ip */
  webSecret: process.env.WEB_SECRET ?? "",
  /** Khoá của lời gọi định kỳ (nhắc hạn nhiệm vụ): dịch vụ hẹn giờ bên ngoài gửi kèm header x-cron-secret */
  cronSecret: process.env.CRON_SECRET ?? "",
  /** địa chỉ trang quản trị (Next.js) — dùng cho link trong email và kiểm tra Origin */
  appUrl: (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  smtp: {
    host: process.env.SMTP_HOST ?? "",
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
    from: process.env.SMTP_FROM ?? process.env.SMTP_USER ?? "",
  },
  /**
   * Gửi email qua API HTTPS (Render gói miễn phí chặn cổng SMTP 25/465/587).
   * Có RESEND_API_KEY → Resend; có BREVO_API_KEY → Brevo; không có → SMTP ở trên (nếu có).
   */
  mail: {
    resendKey: process.env.RESEND_API_KEY ?? "",
    brevoKey: process.env.BREVO_API_KEY ?? "",
    /** "Light Up Your Talent Future <no-reply@ten-mien.vn>" — địa chỉ phải thuộc tên miền đã xác minh ở Resend / Brevo */
    from: process.env.MAIL_FROM ?? process.env.SMTP_FROM ?? "",
  },
  /** Cloudflare R2 (lưu ảnh, giấy tờ). Thiếu 1 biến → lưu trong MongoDB (GridFS) như cũ */
  r2: {
    accountId: process.env.R2_ACCOUNT_ID ?? "",
    accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
    bucket: process.env.R2_BUCKET ?? "",
  },
};

/** cookie phiên đăng nhập (thành viên và quản trị dùng chung 1 tài khoản) */
export const SESSION_COOKIE = "luyt_token";
/** tên hiển thị trong email */
export const BRAND = "Light Up Your Talent Future";
/** tiền tố mã thành viên: LUYT-2026-0001 */
export const CODE_PREFIX = "LUYT";
