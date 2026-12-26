import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/business";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/admin", "/track", "/garage", "/compare", "/api/"] }, sitemap: `${siteUrl}/sitemap.xml` };
}
