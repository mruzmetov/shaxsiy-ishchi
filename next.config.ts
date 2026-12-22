import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ro'yxatdan o'tish alohida sahifa emas: birinchi kirishda hisob yaratiladi.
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
