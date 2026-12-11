import { cacheLife, cacheTag } from "next/cache";
import type { QueryParams } from "next-sanity";
import { client } from "./client";

/**
 * Document types double as cache tags. The publish webhook
 * (src/app/api/revalidate) calls revalidateTag(<_type>, { expire: 0 }) for
 * the type that changed; the `content` cache profile (next.config.ts)
 * refreshes everything within a minute even without it.
 */
export const CONTENT_TAGS = [
  "work",
  "workType",
  "homePage",
  "siteSettings",
] as const;
export type ContentTag = (typeof CONTENT_TAGS)[number];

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
  cacheLife("content");
  return client.fetch<T>(query, params);
}
