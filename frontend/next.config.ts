import type { NextConfig } from "next";

import { menuImagePattern } from "./src/shared/config/menu-image";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["10.245.201.216"],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [menuImagePattern],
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
