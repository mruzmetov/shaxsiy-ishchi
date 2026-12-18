import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ro'yxatdan o'tish alohida sahifa emas: Google bilan birinchi kirishda hisob yaratiladi.
  async redirects() {
    return [{ source: "/royxat", destination: "/kirish", permanent: true }];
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


// `next dev` da Cloudflare binding'lari (lokal D1) ishlashi uchun
import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev());
