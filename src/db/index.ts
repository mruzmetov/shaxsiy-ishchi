import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// postgres-js ulanishni birinchi so'rovda ochadi, shuning uchun build vaqtida
// DATABASE_URL bo'lmasa ham xato bermaydi.
const url = process.env.DATABASE_URL ?? "";

// Dev rejimida qayta yuklashlarda ulanishlar ko'payib ketmasligi uchun
const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };
const client = globalForDb.pg ?? postgres(url, { max: 10 });
if (process.env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema });
