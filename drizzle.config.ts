import { defineConfig } from "drizzle-kit";

// Migratsiya yaratish: npm run db:generate. Qo'llash: npm run db:migrate (scripts/migrate.ts).
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
});
