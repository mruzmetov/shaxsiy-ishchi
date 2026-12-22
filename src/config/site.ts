/**
 * Brend sozlamalari. Nomni o'zgartirish uchun shu faylni yoki
 * NEXT_PUBLIC_APP_NAME muhit o'zgaruvchisini tahrirlang.
 */
export const site = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "Panel",
  tagline: "Ishlaringiz, maqsadlaringiz va moliyangiz bir joyda",
  description:
    "Loyihalar, maqsadlar, kundalik, uchrashuvlar, orzular va moliyani yuritish uchun shaxsiy panel.",
};

/** Saytning to'liq manzili (to'lovdan keyin qaytish uchun). O'z domeningiz bo'lsa APP_URL ga yozing. */
export function siteUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const vercel =
    process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}
