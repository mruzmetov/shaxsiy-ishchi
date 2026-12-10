/**
 * Chatda tanlanadigan modellar. Model id'larini muhit o'zgaruvchilari orqali
 * almashtirish mumkin, kod o'zgarmaydi. Kaliti yo'q model ro'yxatda o'chiq ko'rinadi.
 * "demo" modeli kalitsiz ishlaydi: oddiy qoidalar bilan matndan ma'lumot ajratadi.
 */
export type ModelKey = "claude" | "gpt" | "gemini" | "demo";

export type ModelOption = { key: ModelKey; label: string; available: boolean };

export const MODEL_LABELS: Record<ModelKey, string> = {
  claude: "Claude",
  gpt: "ChatGPT",
  gemini: "Gemini",
  demo: "Demo (kalitsiz)",
};

export const isModelKey = (v: unknown): v is ModelKey =>
  typeof v === "string" && v in MODEL_LABELS;
