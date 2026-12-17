import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// Next.js bilan bir xil .env fayllaridan o'qish
for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
