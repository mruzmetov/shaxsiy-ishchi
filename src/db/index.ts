import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

type Db = ReturnType<typeof make>;

const make = (d1: CloudflareEnv["DB"]) => drizzle(d1, { schema });

// Baza: Cloudflare D1 (wrangler.jsonc dagi "DB" binding'i).
// `next dev` da OpenNext lokal D1 nusxasini beradi (.wrangler/state), production'da haqiqiy D1.
// D1 binding'i so'rovga bog'liq emas, shuning uchun bitta drizzle obyekti qayta ishlatiladi.
const cache = new WeakMap<CloudflareEnv["DB"], Db>();

function current(): Db {
  const d1 = getCloudflareContext().env.DB;
  let d = cache.get(d1);
  if (!d) cache.set(d1, (d = make(d1)));
  return d;
}

export const db = new Proxy({} as Db, {
  get(_t, prop) {
    const d = current();
    const v = Reflect.get(d, prop, d);
    return typeof v === "function" ? v.bind(d) : v;
  },
});
