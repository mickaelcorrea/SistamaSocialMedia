import type { NextConfig } from "next";

// No GitHub Pages o site é estático e fica em /<nome-do-repositório>.
// O workflow define GITHUB_PAGES=true e BASE_PATH; localmente nada muda.
const pages = process.env.GITHUB_PAGES === "true";
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  cacheComponents: !pages,
  partialPrefetching: !pages,
  ...(pages && {
    output: "export",
    basePath,
    trailingSlash: true,
    images: { unoptimized: true },
  }),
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
