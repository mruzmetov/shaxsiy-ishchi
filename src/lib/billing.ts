import "server-only";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { aiUsage, creditPurchases, users } from "@/db/schema";
import { isPremium, monthlyLimit, periodOf, PLANS, quotaFrom, type PlanKey, type Quota } from "@/config/tarif";

export type Charge = { source: "free" | "paid"; period: string };

export async function getQuota(userId: string): Promise<Quota> {
  const period = periodOf();
  const [[usage], [user]] = await Promise.all([
    db
      .select({ used: aiUsage.used })
      .from(aiUsage)
      .where(and(eq(aiUsage.userId, userId), eq(aiUsage.period, period))),
    db
      .select({ paid: users.paidCredits, premiumUntil: users.premiumUntil })
      .from(users)
      .where(eq(users.id, userId)),
  ]);
  return quotaFrom(period, usage?.used ?? 0, user?.paid ?? 0, isPremium(user?.premiumUntil));
}

export async function getPremiumUntil(userId: string) {
  const [u] = await db.select({ until: users.premiumUntil }).from(users).where(eq(users.id, userId));
  return isPremium(u?.until) ? u!.until : null;
}

export const userIsPremium = async (userId: string) => Boolean(await getPremiumUntil(userId));

/**
 * Bitta AI so'rovini hisobdan yechadi: avval oylik limit (bepul yoki Premium), keyin sotib olingan xabarlar.
 * Har ikki qadam bitta atomar SQL bilan bajariladi, shuning uchun bir vaqtdagi so'rovlar
 * limitdan oshib keta olmaydi. Hech narsa qolmagan bo'lsa null qaytadi.
 */
export async function chargeMessage(userId: string): Promise<Charge | null> {
  const period = periodOf();
  const limit = monthlyLimit(await userIsPremium(userId));
  const free = await db
    .insert(aiUsage)
    .values({ userId, period, used: 1 })
    .onConflictDoUpdate({
      target: [aiUsage.userId, aiUsage.period],
      set: { used: sql`${aiUsage.used} + 1` },
      setWhere: lt(aiUsage.used, limit),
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
export async function createPurchase(userId: string, plan: PlanKey, provider: string) {
  const p = PLANS[plan];
  const [row] = await db
    .insert(creditPurchases)
    .values({ userId, kind: plan, messages: p.messages, months: p.months, amountUzs: p.priceUzs, provider })
    .returning();
  return row;
}

/**
 * To'lov tasdiqlanganda xabarlarni qo'shadi yoki Premium muddatini uzaytiradi. Idempotent: to'lov tizimi
 * webhook'ni qayta yuborsa ham xabarlar ikki marta qo'shilmaydi.
 */
export async function markPurchasePaid(purchaseId: string, providerRef?: string) {
  return db.transaction(async (tx) => {
    // Holatni "kutilmoqda" -> "tolangan" ga o'tkazish atomar: qayta kelgan webhook bo'sh natija oladi.
    const [p] = await tx
      .update(creditPurchases)
      .set({ status: "tolangan", paidAt: new Date(), providerRef })
      .where(and(eq(creditPurchases.id, purchaseId), eq(creditPurchases.status, "kutilmoqda")))
      .returning();
    if (!p) return false;
    await tx
      .update(users)
      .set({
        paidCredits: sql`${users.paidCredits} + ${p.messages}`,
        // max(hozir, joriy muddat) + N oy
        ...(p.months > 0 && {
          premiumUntil: sql`greatest(coalesce(${users.premiumUntil}, now()), now()) + make_interval(months => ${p.months})`,
        }),
      })
      .where(eq(users.id, p.userId));
    return true;
  });
}

/** To'lov oynasi muddati tugasa yoki bekor qilinsa. To'langan xaridga tegmaydi. */
export async function cancelPurchase(purchaseId: string) {
  await db
    .update(creditPurchases)
    .set({ status: "bekor" })
    .where(and(eq(creditPurchases.id, purchaseId), eq(creditPurchases.status, "kutilmoqda")));
}

/** Webhook uchun: xaridni id bo'yicha topadi (foydalanuvchi sessiyasi yo'q, so'rov imzosi tekshirilgan). */
export async function getPurchase(purchaseId: string) {
  const [p] = await db.select().from(creditPurchases).where(eq(creditPurchases.id, purchaseId)).limit(1);
  return p ?? null;
}
