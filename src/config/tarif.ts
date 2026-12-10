/** Tarif sozlamalari. Narx va limitlarni shu yerda o'zgartiring. */
export const TARIF = {
  /** Har oy beriladigan bepul AI so'rovlari */
  freeMonthly: 100,
  /** Bitta paketdagi xabarlar soni */
  packMessages: 100,
  /** Paket narxi, so'mda */
  packPriceUzs: 25_000,
} as const;

export type Quota = {
  period: string;
  freeUsed: number;
  freeLeft: number;
  paidLeft: number;
  /** Hozir yuborish mumkin bo'lgan jami xabarlar */
  left: number;
};

/** Oylik bepul limitdan keyin sotib olingan xabarlar ishlatiladi. */
export function quotaFrom(period: string, freeUsed: number, paidCredits: number): Quota {
  const freeLeft = Math.max(0, TARIF.freeMonthly - freeUsed);
  const paidLeft = Math.max(0, paidCredits);
  return { period, freeUsed, freeLeft, paidLeft, left: freeLeft + paidLeft };
}

/** "YYYY-MM" Toshkent vaqti bo'yicha: oy almashganda bepul limit yangilanadi. */
export const periodOf = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit" }).format(d);
