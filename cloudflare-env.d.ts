// Cloudflare binding'lari (wrangler.jsonc bilan mos bo'lishi kerak)
import type { D1Database, Fetcher } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    ASSETS: Fetcher;
  }
}
