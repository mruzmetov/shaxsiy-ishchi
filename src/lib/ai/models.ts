/**
 * Chatda tanlanadigan modellar. Model id'larini muhit o'zgaruvchilari orqali
 * almashtirish mumkin, kod o'zgarmaydi. Kaliti yo'q model ro'yxatda o'chiq ko'rinadi.
 * "demo" modeli kalitsiz ishlaydi: oddiy qoidalar bilan matndan ma'lumot ajratadi.
 */
export type ModelKey = "haiku" | "claude" | "opus" | "gpt" | "gemini" | "demo";

export type ModelOption = { key: ModelKey; label: string; available: boolean; premiumOnly: boolean };

export const MODEL_LABELS: Record<ModelKey, string> = {
  haiku: "Claude Haiku",
  claude: "Claude Sonnet",
  opus: "Claude Opus",
  gpt: "ChatGPT",
  gemini: "Gemini",
  demo: "Demo (kalitsiz)",
};

/** Faqat Premium foydalanuvchilar tanlay oladigan modellar */
export const PREMIUM_MODELS: ModelKey[] = ["opus"];

export const isModelKey = (v: unknown): v is ModelKey =>
  typeof v === "string" && v in MODEL_LABELS;
