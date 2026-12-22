import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Next.js'dan tashqarida "server-only" xato beradi, testda bo'sh modul kerak
      "server-only": path("./node_modules/server-only/empty.js"),
    },
  },
});
