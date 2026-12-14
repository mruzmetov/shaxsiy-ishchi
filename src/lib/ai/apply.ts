import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { dreams, goals, ideas, projects, savings, skills, transactions } from "@/db/schema";
import { todayISO } from "@/lib/format";
import { bankKey, flowKey } from "@/lib/world/types";
import type { Intent } from "./intents";

/** Maqsad id'si haqiqatan shu foydalanuvchiniki ekanini tekshiradi. */
async function ownGoal(userId: string, goalId?: string) {
  if (!goalId) return null;
  const g = await db.query.goals.findFirst({
    where: and(eq(goals.id, goalId), eq(goals.userId, userId)),
    columns: { id: true },
  });
  return g?.id ?? null;
}

/** Niyatni bazaga yozadi va olamdagi tegishli bino kalitini qaytaradi. */
export async function applyIntent(userId: string, intent: Intent): Promise<string> {
  const today = todayISO();
  switch (intent.type) {
    case "omonat": {
      const d = intent.data;
      await db
        .insert(savings)
        .values({
          userId,
          bank: d.bank,
          amount: d.amount.toFixed(2),
          currency: d.currency,
          rate: d.rate?.toFixed(2),
          note: d.note,
          goalId: await ownGoal(userId, d.goalId),
          depositedOn: today,
        });
      return bankKey(d.bank);
    }
    case "tranzaksiya": {
      const d = intent.data;
      await db
        .insert(transactions)
        .values({
          userId,
          kind: d.kind,
          amount: d.amount.toFixed(2),
          currency: d.currency,
          category: d.category,
          note: d.note,
          occurredOn: d.occurredOn ?? today,
        });
      return flowKey(d.kind, d.category);
    }
    case "maqsad": {
      const [row] = await db
        .insert(goals)
        .values({ userId, ...intent.data })
        .returning({ id: goals.id });
      return `maqsad:${row.id}`;
    }
    case "konikma": {
      const d = intent.data;
      const [row] = await db
        .insert(skills)
        .values({ userId, ...d, goalId: await ownGoal(userId, d.goalId) })
        .returning({ id: skills.id });
      return `konikma:${row.id}`;
    }
    case "goya": {
      const d = intent.data;
      const [row] = await db
        .insert(ideas)
        .values({ userId, ...d, goalId: await ownGoal(userId, d.goalId) })
        .returning({ id: ideas.id });
      return `goya:${row.id}`;
    }
    case "loyiha": {
      const [row] = await db
        .insert(projects)
        .values({ userId, ...intent.data })
        .returning({ id: projects.id });
      return `loyiha:${row.id}`;
    }
    case "orzu": {
      const [row] = await db
        .insert(dreams)
        .values({ userId, ...intent.data })
        .returning({ id: dreams.id });
      return `orzu:${row.id}`;
    }
  }
}
