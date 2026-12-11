import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Everything but the embedded Studio is crawlable (plan §6). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/studio" },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
