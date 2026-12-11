import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { getSitemap } from "@/sanity/lib/content";
import { SITE_URL } from "@/lib/site";

/** Home + every work (plan §6). Prerendered; the content tags refresh it. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("content");
  const { home, works } = await getSitemap();
  return [
    {
      url: SITE_URL,
      lastModified: home ?? undefined,
      changeFrequency: "monthly",
      priority: 1,
    },
    ...works.map((w) => ({
      url: `${SITE_URL}/work/${w.slug}`,
      lastModified: w._updatedAt,
      changeFrequency: "yearly" as const,
      priority: 0.8,
    })),
  ];
}
