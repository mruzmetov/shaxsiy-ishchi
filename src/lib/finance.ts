import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { todayISO } from "./format";

/** Joriy oy bo'yicha valyutalar kesimida daromad/xarajat yig'indisi. */
export async function monthTotals(userId: string) {
  const monthStart = `${todayISO().slice(0, 7)}-01`;
  const rows = await db
    .select({
      currency: transactions.currency,
      kind: transactions.kind,
      total: sql<string>`sum(${transactions.amount})`,
    })
    .from(transactions)
    .where(and(eq(transactions.userId, userId), gte(transactions.occurredOn, monthStart)))
    .groupBy(transactions.currency, transactions.kind);

  const byCurrency = new Map<string, { income: number; expense: number }>();
  for (const r of rows) {
    const t = byCurrency.get(r.currency) ?? { income: 0, expense: 0 };
    if (r.kind === "daromad") t.income += Number(r.total);
    else t.expense += Number(r.total);
    byCurrency.set(r.currency, t);
  }
  return [...byCurrency.entries()].map(([currency, t]) => ({ currency, ...t }));
}
