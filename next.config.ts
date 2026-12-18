import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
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
