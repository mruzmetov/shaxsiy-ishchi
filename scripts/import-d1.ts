import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { getTableColumns, getTableName } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as s from "../src/db/schema";
import { decryptForUser, parseMasterKey } from "../src/lib/crypto";

/**
 * Eski Cloudflare D1 bazasidagi ma'lumotlarni Supabase'ga ko'chiradi (bir martalik).
 *
 *   npx wrangler d1 export shaxsiy-ishchi --remote --output d1.sql
 *   npm run db:import-d1 -- d1.sql
 *
 * Foydalanuvchi id'lari saqlanadi, chunki shifrlash kaliti ulardan hosil qilinadi. Hammasi bitta
 * tranzaksiyada: xato bo'lsa hech narsa yozilmaydi. Qayta ishga tushirish xavfsiz.
 */
const TABLES: PgTable[] = [
  s.users, s.goals, s.projects, s.journalEntries, s.meetings, s.dreams, s.transactions,
  s.savings, s.skills, s.ideas, s.chatMessages, s.aiUsage, s.creditPurchases,
];

const convert = (value: unknown, dataType: string) => {
  if (value === null || value === undefined) return value;
  if (dataType === "date") return new Date(Number(value));
  if (dataType === "boolean") return Boolean(value);
  if (dataType === "string") return String(value);
  return value;
};

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Foydalanish: npm run db:import-d1 -- d1.sql");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL o'rnatilmagan");
  const master = parseMasterKey(process.env.ENCRYPTION_KEY);

  const old = new DatabaseSync(":memory:");
  // D1 eksportida jadvallar tartibi FK'ga mos kelmasligi mumkin
  old.exec("PRAGMA foreign_keys = OFF");
  old.exec(readFileSync(file, "utf8"));
  const all = (table: string) => old.prepare(`SELECT * FROM "${table}"`).all() as Record<string, unknown>[];

  // Kalit eski saytdagidan boshqa bo'lsa, ko'chirilgan kundalik ochilmaydi. Yozishdan oldin tekshiramiz.
  for (const table of ["journal_entries", "chat_messages"]) {
    for (const row of all(table)) {
      try {
        decryptForUser(master, String(row.user_id), String(row.content_enc));
      } catch {
        throw new Error(`ENCRYPTION_KEY eski saytdagi kalitga mos emas (${table}). Hech narsa ko'chirilmadi.`);
      }
    }
  }

  const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 });
  try {
    await drizzle(sql).transaction(async (tx) => {
      const existing = await tx.select({ id: s.users.id, email: s.users.email }).from(s.users);
      for (const u of all("users")) {
        const clash = existing.find((e) => e.email === u.email && e.id !== u.id);
        if (clash) {
          throw new Error(
            "Eski foydalanuvchi yangi saytga ko'chirishdan oldin kirib qo'ygan, shuning uchun hisoblar to'qnashdi. " +
              "Yangi saytdagi bo'sh hisobni o'chirib, qayta ishga tushiring.",
          );
        }
      }
      for (const table of TABLES) {
        const name = getTableName(table);
        const columns = Object.entries(getTableColumns(table));
        const rows = all(name).map((row) =>
          Object.fromEntries(
            columns.filter(([, c]) => c.name in row).map(([key, c]) => [key, convert(row[c.name], c.dataType)]),
          ),
        );
        let added = 0;
        for (let i = 0; i < rows.length; i += 200) {
          added += (await tx.insert(table).values(rows.slice(i, i + 200)).onConflictDoNothing()).count;
        }
        console.log(`${name}: ${rows.length} ta qator, ${added} tasi yangi`);
      }
    });
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
