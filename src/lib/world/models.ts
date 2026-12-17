/**
 * 3D maketlar katalogi. Foydalanuvchi aytgan narsa (orzu, maqsad, g'oya...) uchun
 * mos maket tanlanadi: "iPhone 18 Pro Max olaman" → telefon maketi.
 * LLM tool'da shu ro'yxatdan tanlaydi; demo rejimda va eski yozuvlarda pickModel ishlaydi.
 */
import { normUz } from "../ai/uz";

export const MODEL_KEYS = [
  "telefon",
  "noutbuk",
  "soat",
  "mashina",
  "uy",
  "samolyot",
  "kitob",
  "diplom",
  "sport",
  "gitara",
  "uzuk",
  "tangalar",
  "raketa",
  "kamera",
  "kubok",
  "yurak",
  "sovga",
] as const;

export type ModelKey3D = (typeof MODEL_KEYS)[number];

export const MODEL_LABELS_3D: Record<ModelKey3D, string> = {
  telefon: "Telefon",
  noutbuk: "Noutbuk",
  soat: "Soat",
  mashina: "Mashina",
  uy: "Uy",
  samolyot: "Sayohat",
  kitob: "Kitob",
  diplom: "Ta'lim",
  sport: "Sport",
  gitara: "Musiqa",
  uzuk: "Oila qurish",
  tangalar: "Pul",
  raketa: "Biznes",
  kamera: "Kamera",
  kubok: "G'alaba",
  yurak: "Oila va sog'liq",
  sovga: "Orzu",
};

export const isModelKey3D = (v: unknown): v is ModelKey3D =>
  typeof v === "string" && (MODEL_KEYS as readonly string[]).includes(v);

// Tartib muhim: aniqroq so'zlar oldin (masalan "uylanish" → uzuk, "uy" emas)
const RULES: [ModelKey3D, RegExp][] = [
  ["soat", /apple watch|\bsoat|rolex|smart ?watch|casio/],
  ["telefon", /iphone|ayfon|ayfon|telefon|smartfon|samsung|galaxy|pixel|xiaomi|redmi|honor|\bvivo\b|realme/],
  ["noutbuk", /noutbuk|laptop|macbook|kompyuter|\bpc\b|imac|ipad|planshet/],
  ["uzuk", /uylan|turmush|nikoh|to'y|kelin|oila qur|sovchi/],
  ["mashina", /mashina|moshina|avtomobil|tesla|bmw|mercedes|\bmers\b|malibu|gentra|cobalt|nexia|spark|damas|tracker|onix|captiva|chevrolet|byd|toyota|lexus|kia|hyundai|porsche|\bavto\b/],
  ["samolyot", /sayohat|samolyot|chet el|xorij|yaponiya|dubay|turkiya|istanbul|amerika|aqsh|yevropa|evropa|koreya|xitoy|london|parij|makka|madina|umra|haj|viza|dunyo bo'ylab|ga borish|ga boraman|ga uchish|ga bordim/],
  ["uy", /(^|[^\p{L}])(uy|kvartira|hovli|villa|dacha|uy-joy)(im|imiz|ingiz)?(ni|ga|da|dagi|ning)?([^\p{L}]|$)/u],
  ["diplom", /universitet|institut|oliygoh|magistr|diplom|bakalavr|doktorantura|phd|grant|o'qishga kir|stipendiya|ielts|toefl|cefr|\bsat\b|xorijda o'qish/],
  ["kitob", /kitob|o'qib chiq|mutolaa|yozuvchi/],
  ["sport", /sport|vazn|ozish|fitnes|\bzal\b|marafon|futbol|boks|yugur|kilogramm|kg\b/],
  ["gitara", /gitara|musiqa|pianino|qo'shiq|dutor|rubob/],
  ["raketa", /startap|startup|biznes|kompaniya|firma|brend|ilova|platforma|loyiha/],
  ["kamera", /kamera|foto|video|bloger|youtube/],
  ["kubok", /chempion|g'olib|yutish|birinchi o'rin|medal|kubok|olimpiada/],
  ["tangalar", /pul|million|milliard|dollar|boy bo'l|daromad|jamg'ar|investitsiya|aktsiya|kripto|omonat/],
  ["yurak", /oila|farzand|ota-ona|onam|otam|sog'liq|baxt|sevgi/],
];

const norm = normUz;

export function pickModel(text: string): ModelKey3D | undefined {
  const t = norm(text);
  return RULES.find(([, re]) => re.test(t))?.[0];
}

export const MODEL_ICON: Record<ModelKey3D, string> = {
  telefon: "📱",
  noutbuk: "💻",
  soat: "⌚",
  mashina: "🚗",
  uy: "🏠",
  samolyot: "✈️",
  kitob: "📚",
  diplom: "🎓",
  sport: "🏋️",
  gitara: "🎸",
  uzuk: "💍",
  tangalar: "💰",
  raketa: "🚀",
  kamera: "📷",
  kubok: "🏆",
  yurak: "❤️",
  sovga: "🎁",
};
