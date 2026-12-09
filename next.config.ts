import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @node-rs/argon2 native modul, bundle qilinmasligi kerak
  output: "standalone",
  serverExternalPackages: ["@node-rs/argon2"],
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
