/**
 * Domain chính thức, dùng cho SEO (sitemap, robots, Open Graph).
 * Thứ tự: NEXT_PUBLIC_SITE_URL (đặt khi có domain riêng, ví dụ https://ten-mien.vn)
 * → domain production Vercel tự cấp → localhost khi chạy trên máy.
 */
const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || (vercelDomain ? `https://${vercelDomain}` : "http://localhost:3000")
).replace(/\/$/, "");
