import type { NextConfig } from "next";

const backend = (process.env.BACKEND_URL || "http://localhost:4000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  // code dùng chung web ↔ api (../shared) được build sẵn ra JS; Next chỉ cần đóng gói lại
  transpilePackages: ["@clb/shared"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  /**
   * Chuyển tiếp sang API NestJS (../api) để mọi thứ nằm chung 1 địa chỉ.
   * Chỉ các đường dẫn trình duyệt gọi thẳng; còn lại server của web gọi API (src/quan-tri/lib/api.ts).
   * - /api/sites/:site/media  trang quản trị tải ảnh lên (kèm cookie đăng nhập)
   * - /api/me/avatar           thành viên tải ảnh đại diện lên
   * - /files/*                ảnh nội dung web, tệp riêng tư (link có hạn)
   */
  async rewrites() {
    return [
      { source: "/api/sites/:site/media", destination: `${backend}/api/sites/:site/media` },
      { source: "/api/me/avatar", destination: `${backend}/api/me/avatar` },
      // tệp đính kèm dự án, sản phẩm nhiệm vụ (trình duyệt tải thẳng lên, kèm cookie đăng nhập)
      { source: "/api/projects/:id/files", destination: `${backend}/api/projects/:id/files` },
      { source: "/api/events/:id/banner", destination: `${backend}/api/events/:id/banner` },
      { source: "/api/library/items/:id/:kind(cover|file)", destination: `${backend}/api/library/items/:id/:kind` },
      { source: "/api/me/portfolio/:id/evidence", destination: `${backend}/api/me/portfolio/:id/evidence` },
      { source: "/api/riva/advisors/:id/photo", destination: `${backend}/api/riva/advisors/:id/photo` },
      { source: "/api/riva/brand", destination: `${backend}/api/riva/brand` },
      { source: "/api/tasks/:id/files", destination: `${backend}/api/tasks/:id/files` },
      { source: "/files/:path*", destination: `${backend}/files/:path*` },
    ];
  },
};

export default nextConfig;
