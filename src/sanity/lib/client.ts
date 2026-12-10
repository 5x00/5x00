import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "../env";

// Reads published content from the public dataset. The API CDN is off:
// Next's cache (tagged, revalidated by webhook) is the cache layer, and the
// CDN could serve stale content right after a publish.
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  perspective: "published",
});
