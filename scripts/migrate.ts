import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

/**
 * drizzle/ papkasidagi yangi migratsiyalarni Supabase'ga qo'llaydi.
 * Vercel'da har bir production build'dan oldin o'zi ishlaydi (package.json: vercel-build).
 * Preview build'lar production bazasini o'zgartirmasligi uchun o'tkazib yuboriladi.
 */
async function main() {
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
    console.log("Preview build: migratsiya o'tkazib yuborildi");
    return;
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL o'rnatilmagan");
  const sql = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
  try {
    await migrate(drizzle(sql), { migrationsFolder: "drizzle" });
    console.log("Migratsiyalar qo'llandi");
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
