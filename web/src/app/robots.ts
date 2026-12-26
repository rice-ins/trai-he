import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils/site-url";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/login", "/dat-mat-khau", "/api/"] }], sitemap: `${siteUrl}/sitemap.xml` };
}
