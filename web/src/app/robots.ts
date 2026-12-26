import type { MetadataRoute } from "next";
import { demoMode } from "@/lib/demo/mode";
import { siteUrl } from "@/lib/utils/site-url";

export default function robots(): MetadataRoute.Robots {
  // bản xem thử có nội dung minh hoạ → không cho máy tìm kiếm lưu
  if (demoMode()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/login", "/dat-mat-khau", "/api/"] }], sitemap: `${siteUrl}/sitemap.xml` };
}
