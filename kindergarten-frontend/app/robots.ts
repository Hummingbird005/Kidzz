import type { MetadataRoute } from "next";
import { siteUrl } from "@/services/server";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: ["/", "/api/v1/media/"], disallow: ["/admin", "/api/"] }, sitemap: `${siteUrl}/sitemap.xml` };
}
