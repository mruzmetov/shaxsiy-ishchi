import "server-only";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { aiUsage, creditPurchases, users } from "@/db/schema";
import { periodOf, quotaFrom, TARIF, type Quota } from "@/config/tarif";

export type Charge = { source: "free" | "paid"; period: string };

export async function getQuota(userId: string): Promise<Quota> {
  const period = periodOf();
  const [[usage], [user]] = await Promise.all([
    db
      .select({ used: aiUsage.used })
      .from(aiUsage)
      .where(and(eq(aiUsage.userId, userId), eq(aiUsage.period, period))),
    db.select({ paid: users.paidCredits }).from(users).where(eq(users.id, userId)),
  ]);
  return quotaFrom(period, usage?.used ?? 0, user?.paid ?? 0);
}

/**
 * Bitta AI so'rovini hisobdan yechadi: avval oylik bepul limit, keyin sotib olingan xabarlar.
 * Har ikki qadam bitta atomar SQL bilan bajariladi, shuning uchun bir vaqtdagi so'rovlar
 * limitdan oshib keta olmaydi. Hech narsa qolmagan bo'lsa null qaytadi.
 */
export async function chargeMessage(userId: string): Promise<Charge | null> {
  const period = periodOf();
  const free = await db
    .insert(aiUsage)
    .values({ userId, period, used: 1 })
    .onConflictDoUpdate({
      target: [aiUsage.userId, aiUsage.period],
      set: { used: sql`${aiUsage.used} + 1` },
      setWhere: lt(aiUsage.used, TARIF.freeMonthly),
    })
    .returning({ used: aiUsage.used });
  if (free.length) return { source: "free", period };

  const paid = await db
    .update(users)
    .set({ paidCredits: sql`${users.paidCredits} - 1` })
    .where(and(eq(users.id, userId), gt(users.paidCredits, 0)))
    .returning({ left: users.paidCredits });
  return paid.length ? { source: "paid", period } : null;
}

/** AI xato bersa, yechilgan xabar qaytariladi. */
export async function refundMessage(userId: string, charge: Charge) {
  if (charge.source === "free") {
    await db
      .update(aiUsage)
      .set({ used: sql`greatest(${aiUsage.used} - 1, 0)` })
      .where(and(eq(aiUsage.userId, userId), eq(aiUsage.period, charge.period)));
  } else {
    await db
      .update(users)
      .set({ paidCredits: sql`${users.paidCredits} + 1` })
      .where(eq(users.id, userId));
  }
}

/** Yangi xarid yozuvi (holati "kutilmoqda"). To'lov tasdiqlangach markPurchasePaid chaqiriladi. */
export async function createPurchase(userId: string, provider: string) {
  const [row] = await db
    .insert(creditPurchases)
    .values({ userId, messages: TARIF.packMessages, amountUzs: TARIF.packPriceUzs, provider })
    .returning();
  return row;
}

/**
 * To'lov tasdiqlanganda xabarlarni hisobga qo'shadi. Idempotent: to'lov tizimi
 * webhook'ni qayta yuborsa ham xabarlar ikki marta qo'shilmaydi.
 */
export async function markPurchasePaid(purchaseId: string, providerRef?: string) {
  return db.transaction(async (tx) => {
    const [p] = await tx
      .update(creditPurchases)
      .set({ status: "tolangan", paidAt: new Date(), providerRef })
      .where(and(eq(creditPurchases.id, purchaseId), eq(creditPurchases.status, "kutilmoqda")))
      .returning();
    if (!p) return false;
    await tx
      .update(users)
      .set({ paidCredits: sql`${users.paidCredits} + ${p.messages}` })
      .where(eq(users.id, p.userId));
    return true;
  });
}
