import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Off for now: most of the app is per-user, cookie-based pages (planner,
  // shopping list, budget, tracker), which gain little from component caching
  // and partial prefetching. Revisit later for public recipe pages.
  cacheComponents: false,
  partialPrefetching: false,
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
