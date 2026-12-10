import { z } from "zod";

/**
 * Chatdan ajratiladigan ma'lumot turlari ("niyatlar"). Har biri LLM uchun
 * tool sxemasi ham bo'ladi, demo parser ham shu turlarni qaytaradi.
 * Yagona manba: bazaga yozish faqat shu sxemadan o'tgan ma'lumot bilan bo'ladi.
 */
const money = z.number().positive().max(1e13);
const currency = z.enum(["UZS", "USD", "EUR", "RUB"]).default("UZS");
const isoDate = z.iso.date();
const goalId = z
  .uuid()
  .optional()
  .describe("Bog'liq maqsad id'si (faqat ro'yxatda berilgan maqsadlardan)");

export const intentSchemas = {
  omonat: z.object({
    bank: z.string().trim().min(1).max(80).describe("Bank nomi, noma'lum bo'lsa 'Bank'"),
    amount: money,
    currency,
    rate: z.number().min(0).max(100).optional().describe("Yillik foiz, agar aytilgan bo'lsa"),
    note: z.string().trim().max(300).optional(),
    goalId,
  }),
  tranzaksiya: z.object({
    kind: z.enum(["daromad", "xarajat"]),
    amount: money,
    currency,
    category: z.string().trim().max(60).optional().describe("Masalan: oziq-ovqat, transport, maosh"),
    note: z.string().trim().max(300).optional(),
    occurredOn: isoDate.optional().describe("YYYY-MM-DD, aytilmasa bugun"),
  }),
  maqsad: z.object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
    horizon: z.enum(["qisqa", "orta", "uzoq"]).default("orta").describe("qisqa: <1 yil, orta: 1-3 yil, uzoq: 3+ yil"),
    targetDate: isoDate.optional(),
  }),
  konikma: z.object({
    name: z.string().trim().min(1).max(80),
    level: z.number().int().min(1).max(5).default(1).describe("1 boshlang'ich ... 5 ekspert"),
    category: z.string().trim().max(60).optional(),
    note: z.string().trim().max(300).optional(),
    goalId,
  }),
  goya: z.object({
    title: z.string().trim().min(1).max(120),
    note: z.string().trim().max(500).optional(),
    goalId,
  }),
  loyiha: z.object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
    status: z.enum(["rejada", "jarayonda", "tugallangan"]).default("rejada"),
  }),
  orzu: z.object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
    category: z.string().trim().max(60).optional(),
  }),
} as const;

export type IntentType = keyof typeof intentSchemas;
export type Intent = {
  [K in IntentType]: { type: K; data: z.output<(typeof intentSchemas)[K]> };
}[IntentType];

export const intentDescriptions: Record<IntentType, string> = {
  omonat: "Bankka omonat (depozit) qo'yilganini yozadi. Olamda bank binosi quriladi.",
  tranzaksiya: "Daromad yoki xarajatni yozadi. Olamda bozor (xarajat) yoki ishxona (daromad) quriladi.",
  maqsad: "Kelajakdagi maqsadni yozadi. Olamda minora quriladi.",
  konikma: "Ko'nikmani (bilim, malaka) yozadi. Olamda akademiya quriladi.",
  goya: "G'oya yoki fikrni yozadi. Olamda chiroq paydo bo'ladi.",
  loyiha: "Loyiha yoki ishni yozadi (o'tmishdagi yoki hozirgi). Olamda ustaxona quriladi.",
  orzu: "Orzuni yozadi. Olamda qasr quriladi.",
};
