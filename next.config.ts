import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker uchun standalone; Cloudflare uchun OpenNext o'zi moslaydi
  output: "standalone",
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

