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
     */
    content: { stale: 60, revalidate: 60, expire: 60 * 60 * 24 * 7 },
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
