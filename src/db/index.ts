import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Db = ReturnType<typeof make>;

// postgres-js ulanishni birinchi so'rovda ochadi, shuning uchun build vaqtida
// DATABASE_URL bo'lmasa ham xato bermaydi.
function make(perRequest: boolean) {
  const url = process.env.DATABASE_URL ?? "";
  const client = perRequest
    ? // Cloudflare Workers ulanishni so'rovlar orasida bo'lishishga ruxsat bermaydi
      postgres(url, { max: 1, fetch_types: false, prepare: false })
    : postgres(url, { max: 10 });
  return drizzle(client, { schema });
}

const onWorkers =
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

// Node (lokal, Docker): bitta umumiy pool.
// Workers: har bir so'rov uchun alohida ulanish, so'rov konteksti bo'yicha keshlanadi.
const globalForDb = globalThis as unknown as { db?: Db };
const perRequest = new WeakMap<object, Db>();

function current(): Db {
  if (!onWorkers) {
    globalForDb.db ??= make(false);
    return globalForDb.db;
  }
  const key = requestKey();
  if (!key) return make(true);
  let d = perRequest.get(key);
  if (!d) perRequest.set(key, (d = make(true)));
  return d;
}

function requestKey(): object | undefined {
  // OpenNext har bir so'rov uchun kontekstni shu symbol ostida saqlaydi
  const ctx = (globalThis as Record<symbol, { ctx?: object } | undefined>)[
    Symbol.for("__cloudflare-context__")
  ];
  return ctx?.ctx;
}

export const db = new Proxy({} as Db, {
  get(_t, prop) {
    const d = current();
    const v = Reflect.get(d, prop, d);
    return typeof v === "function" ? v.bind(d) : v;
  },
});
