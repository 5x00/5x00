import type { NextConfig } from "next";

/**
 * Work slugs that changed when works were renamed or merged in Studio
 * (Dec 2026): old slug → new slug, so links already shared keep working.
 * Add a line here whenever a work's slug changes.
 */
const MOVED_WORKS: Record<string, string> = {
  "agoda-migratory-birds": "migration-on-budget-agoda",
  "american-tourister-haul": "the-haul-american-tourister",
  "costa-coffee-ksa": "marketing-film-for-costa-coffee-ksa",
  "cybersecurity-pilot": "edutech-pilot-for-alm",
  "omega-speedmaster": "speedrun-omega",
  "skoda-visuals": "launch-visuals-for-skoda",
  "kludi-concepts": "campaign-visuals-for-kludi",
  "pony-brand-visual-systems": "visual-systems-for-web3-brands",
  "toyota-hilux": "backplates-assets-for-toyota",
  "toyota-glanza": "backplates-assets-for-toyota", // merged into it
  "narrative-driven-exploration": "explorations-2026",
  "cg-motion-explorations": "explorations-2026", // merged into it
};

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  redirects() {
    return Object.entries(MOVED_WORKS).map(([from, to]) => ({
      source: `/work/${from}`,
      destination: `/work/${to}`,
      permanent: true,
    }));
  },
  partialPrefetching: true,
  cacheLife: {
    /**
     * Sanity content. The publish webhook (/api/revalidate) expires a type's
     * tag at once; this is the fallback when no webhook reaches the server
     * (local `pnpm start`, or before the webhook is set up): a visit more
     * than a minute after the last fetch refreshes it in the background.
     * stale (the browser's router cache) must be at least 5 minutes, or the
     * content is left out of the App Shell and client navigations to / and
     * /work/* stop being instant (the "URL data outside of Suspense" insight).
     */
    content: { stale: 60 * 5, revalidate: 60, expire: 60 * 60 * 24 * 7 },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
