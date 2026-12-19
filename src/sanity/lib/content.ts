import { sanityFetch } from "./fetch";
import {
  HOME_QUERY,
  SITEMAP_QUERY,
  WORK_QUERY,
  WORK_SLUGS_QUERY,
} from "./queries";
import type { HomeData, WorkPageData } from "./types";

export function getHome() {
  return sanityFetch<HomeData>({
    query: HOME_QUERY,
    tags: ["homePage", "work", "workType", "siteSettings"],
  });
}

/**
 * One work plus "other works": works sharing a type with it come first,
 * then the rest, each group in All Works order (order number, then name). Open decision #5.
 * Works already shown as related are left out.
 */
export async function getWork(slug: string) {
  const data = await sanityFetch<WorkPageData>({
    query: WORK_QUERY,
    params: { slug },
    tags: ["work", "workType", "siteSettings"],
  });
  if (!data.work) return { ...data, others: [] };

  const typeIds = new Set(data.work.types.map((t) => t._id));
  const shares = (w: WorkPageData["others"][number]) =>
    w.types.some((t) => typeIds.has(t._id));
  const relatedIds = new Set(data.work.related?.map((w) => w._id));
  const rest = data.others.filter((w) => !relatedIds.has(w._id));
  const others = [...rest.filter(shares), ...rest.filter((w) => !shares(w))];
  return { ...data, others };
}

export function getSitemap() {
  return sanityFetch<{
    home: string | null;
    works: { slug: string; _updatedAt: string }[];
  }>({ query: SITEMAP_QUERY, tags: ["homePage", "work"] });
}

export function getWorkSlugs() {
  return sanityFetch<string[]>({ query: WORK_SLUGS_QUERY, tags: ["work"] });
}
