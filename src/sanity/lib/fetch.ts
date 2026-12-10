import { cacheLife, cacheTag } from "next/cache";
import type { QueryParams } from "next-sanity";
import { client } from "./client";

/**
 * Document types double as cache tags. The publish webhook (Phase 5.2) calls
 * revalidateTag(<_type>, { expire: 0 }) for the type that changed.
 */
export type ContentTag = "work" | "workType" | "homePage" | "siteSettings";

export async function sanityFetch<T>({
  query,
  params = {},
  tags,
}: {
  query: string;
  params?: QueryParams;
  tags: ContentTag[];
}): Promise<T> {
  "use cache";
  cacheTag(...tags);
  cacheLife("max");
  return client.fetch<T>(query, params);
}
