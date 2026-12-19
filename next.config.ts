import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // фото профілю до 6 МБ (типовий ліміт дій — 1 МБ)
  experimental: { serverActions: { bodySizeLimit: "7mb" } },
  turbopack: {
    // тести збирають копію сайту в підпапці (tests/run.mjs)
    root: process.env.NEXT_ROOT,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
