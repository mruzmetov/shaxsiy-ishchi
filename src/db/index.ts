import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const make = (url: string) =>
  drizzle(
    // Supabase "Transaction pooler" (6543-port) prepared statement'larni qo'llamaydi, shuning uchun prepare: false.
    postgres(url, { prepare: false, max: 5, idle_timeout: 20, connect_timeout: 10 }),
    { schema },
  );

type Db = ReturnType<typeof make>;

// Dev'da hot reload har safar yangi ulanish ochmasligi uchun globalThis'da saqlanadi.
const store = globalThis as unknown as { __db?: Db };

function current(): Db {
  if (store.__db) return store.__db;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL o'rnatilmagan");
  return (store.__db = make(url));
}

/** Ulanish birinchi so'rovda ochiladi, shuning uchun `next build` paytida DATABASE_URL shart emas. */
export const db = new Proxy({} as Db, {
  get(_t, prop) {
    const d = current();
    const v = Reflect.get(d, prop, d);
    return typeof v === "function" ? v.bind(d) : v;
  },
});
