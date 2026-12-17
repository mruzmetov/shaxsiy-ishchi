import { defineConfig } from "drizzle-kit";

// Faqat migratsiya fayllarini yaratish uchun (npm run db:generate).
// Qo'llash: wrangler d1 migrations apply (package.json dagi db:migrate skriptlari).
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
});
