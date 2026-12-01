import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false, // route-level dynamic/revalidate/fetch caching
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
