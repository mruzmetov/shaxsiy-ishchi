/** Tarif sozlamalari. Narx va limitlarni shu yerda o'zgartiring. */
export const TARIF = {
  /** Bepul tarifda har oy beriladigan AI so'rovlari */
  freeMonthly: 100,
  /** Premium tarifda har oy beriladigan AI so'rovlari */
  premiumMonthly: 1000,
  /** Bitta paketdagi xabarlar soni */
  packMessages: 100,
  /** Paket narxi, so'mda */
  packPriceUzs: 25_000,
} as const;

export type PlanKey = "paket" | "premium_oy" | "premium_yil";

/** Sotib olinadigan narsalar. Yillik Premium: 12 oy, 10 oy narxida. */
export const PLANS: Record<PlanKey, { label: string; priceUzs: number; messages: number; months: number }> = {
  paket: { label: `${TARIF.packMessages} ta xabar paketi`, priceUzs: TARIF.packPriceUzs, messages: TARIF.packMessages, months: 0 },
  premium_oy: { label: "Premium, 1 oy", priceUzs: 49_000, messages: 0, months: 1 },
  premium_yil: { label: "Premium, 12 oy", priceUzs: 490_000, messages: 0, months: 12 },
};

export const PREMIUM_FEATURES: { text: string; soon?: boolean }[] = [
  { text: `Oyiga ${TARIF.premiumMonthly.toLocaleString("uz-UZ")} ta AI xabari (bepulda ${TARIF.freeMonthly})` },
  { text: "Kuchliroq model: Claude Opus" },
  { text: "Server orqali aniq o'zbekcha ovozni matnga aylantirish" },
  { text: "Bank ko'chirmasini import qilish", soon: true },
  { text: "Haftalik AI tahlil va maslahat", soon: true },
];

export type Quota = {
  period: string;
  premium: boolean;
  monthly: number;
  freeUsed: number;
  freeLeft: number;
  paidLeft: number;
  /** Hozir yuborish mumkin bo'lgan jami xabarlar */
  left: number;
};

export const monthlyLimit = (premium: boolean) => (premium ? TARIF.premiumMonthly : TARIF.freeMonthly);

export const isPremium = (premiumUntil: Date | null | undefined, now = new Date()) =>
  Boolean(premiumUntil && premiumUntil > now);

/** Oylik limitdan (bepul yoki Premium) keyin sotib olingan xabarlar ishlatiladi. */
export function quotaFrom(period: string, used: number, paidCredits: number, premium = false): Quota {
  const monthly = monthlyLimit(premium);
  const freeLeft = Math.max(0, monthly - used);
  const paidLeft = Math.max(0, paidCredits);
  return { period, premium, monthly, freeUsed: used, freeLeft, paidLeft, left: freeLeft + paidLeft };
}

/** Premium muddatini uzaytirish: amaldagi muddat tugamagan bo'lsa, uning oxiridan qo'shiladi. */
export function extendPremium(current: Date | null, months: number, now = new Date()) {
  const base = current && current > now ? new Date(current) : new Date(now);
  base.setMonth(base.getMonth() + months);
  return base;
}

/** "YYYY-MM" Toshkent vaqti bo'yicha: oy almashganda limit yangilanadi. */
export const periodOf = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit" }).format(d);
