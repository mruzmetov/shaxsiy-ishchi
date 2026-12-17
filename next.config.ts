import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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


// `next dev` da Cloudflare binding'lari (lokal D1) ishlashi uchun
import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev());
