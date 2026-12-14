/**
 * 3D maketlar katalogi. Foydalanuvchi aytgan narsa (orzu, maqsad, g'oya...) uchun
 * mos maket tanlanadi: "iPhone 18 Pro Max olaman" → telefon maketi.
 * LLM tool'da shu ro'yxatdan tanlaydi; demo rejimda va eski yozuvlarda pickModel ishlaydi.
 */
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
  ["soat", /apple watch|\bsoat|rolex|smart ?watch/],
  ["telefon", /iphone|telefon|smartfon|samsung|galaxy|pixel|xiaomi|redmi/],
  ["noutbuk", /noutbuk|laptop|macbook|kompyuter|kompyuter|\bpc\b|imac/],
  ["uzuk", /uylan|turmush|nikoh|to'y|kelin|oila qur/],
  ["mashina", /mashina|avtomobil|tesla|bmw|mercedes|malibu|gentra|cobalt|chevrolet|byd|toyota|lexus|kia|hyundai|\bavto\b/],
  ["samolyot", /sayohat|samolyot|chet el|xorij|yaponiya|dubay|turkiya|amerika|yevropa|evropa|koreya|xitoy|london|parij|makka|umra|haj|ga borish|ga boraman|ga uchish/],
  ["uy", /(^|[^\p{L}])(uy|kvartira|hovli|villa|dacha|uy-joy)(im|imiz|ingiz)?(ni|ga|da|dagi|ning)?([^\p{L}]|$)/u],
  ["diplom", /universitet|magistr|diplom|bakalavr|doktorantura|phd|grant|o'qishga kir|stipendiya|ielts|sat\b/],
  ["kitob", /kitob|o'qib chiq|mutolaa|yozuvchi/],
  ["sport", /sport|vazn|ozish|fitnes|\bzal\b|marafon|futbol|boks|yugur|kilogramm|kg\b/],
  ["gitara", /gitara|musiqa|pianino|qo'shiq|dutor|rubob/],
  ["raketa", /startap|startup|biznes|kompaniya|firma|brend|ilova|platforma|loyiha/],
  ["kamera", /kamera|foto|video|bloger|youtube/],
  ["kubok", /chempion|g'olib|yutish|birinchi o'rin|medal|kubok|olimpiada/],
  ["tangalar", /pul|million|milliard|dollar|boy bo'l|daromad|jamg'ar|investitsiya|aktsiya|kripto|omonat/],
  ["yurak", /oila|farzand|ota-ona|onam|otam|sog'liq|baxt|sevgi/],
];

const norm = (s: string) => s.toLowerCase().replace(/[ʻʼ’‘`´]/g, "'");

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
