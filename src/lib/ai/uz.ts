/**
 * O'zbekcha gapni "tushunish" uchun qoidaviy yordamchilar (kalitsiz, bepul, tez).
 * - kirill yozuvini lotinga o'giradi ("Айфон оламан" → "ayfon olaman")
 * - fe'l zamoni va maylini aniqlaydi: o'tgan / hozirgi / kelajak, orzu / reja / fakt
 * Demo rejim shu bilan ishlaydi, LLM'ga esa ishora (hint) sifatida beriladi.
 */

const CYR: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l",
  м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh",
  щ: "sh", ъ: "'", ы: "i", ь: "", э: "e", ю: "yu", я: "ya", ў: "o'", қ: "q", ғ: "g'", ҳ: "h",
};

/** Kirill harflarini lotinga o'giradi; lotin matn o'zgarmaydi */
export function toLatin(s: string): string {
  if (!/[Ѐ-ӿ]/.test(s)) return s;
  let out = "";
  for (const ch of s) {
    const low = ch.toLowerCase();
    const lat = CYR[low];
    if (lat === undefined) out += ch;
    else out += ch === low ? lat : lat.charAt(0).toUpperCase() + lat.slice(1);
  }
  return out;
}

/** Kichik harf, lotin, apostroflar bir xil */
export const normUz = (s: string) => toLatin(s).toLowerCase().replace(/[ʻʼ’‘`´]/g, "'");

export type Tense = "otgan" | "hozir" | "kelajak";
export type Mood = "orzu" | "reja" | "fakt";
export type UzAnalysis = { tense: Tense | null; mood: Mood | null; achieved: boolean; deadline: boolean };

const END = "(?=[^\\p{L}']|$)";
const rx = (src: string) => new RegExp(src, "u");

// O'tgan zamon: -dim/-dik/-di, -ganman/-gandim, -ib bo'ldim, "amalga oshdi", "erishdim"
const PAST = rx(
  `(\\p{L}{2,}(dim|dik|dingiz|ganman|gandim|ganmiz)${END})|amalga osh(di|irdim)|erishdim|ro'yobga chiqdi|bitirdim|tugatdim`,
);
// Hozirgi davomiy: -yapman/-moqdaman/-yotibman, "bor", "ishlayman"
const PRESENT = rx(`(\\p{L}{2,}(yapman|yapmiz|moqdaman|moqdamiz|yotibman)${END})|(\\bbor${END})|ishlayman`);
// Kelajak: -aman/-yman (bilaman, ishlayman kabi hozirgi odatlardan tashqari), -moqchiman, -ish(im) kerak
const FUTURE_VERB = rx(`(\\p{L}{2,}(aman|ayman|yman|amiz|moqchiman|maqchiman|moqchimiz)${END})|\\p{L}+ish(im)? kerak|bo'ladi|bo'lsin`);
const HABITUAL = /\b(bilaman|ishlayman|yashayman|o'qiyman|yaxshi ko'raman|tushunaman)\b/;
const ROUTINE = /\b(har (kuni|hafta|oy|ertalab|kech)|doim|odatda|muntazam)\b/;
// "-dim" bilan tugaydigan, lekin fe'l bo'lmagan so'zlar: maqsadim, farzandim...
const NOT_VERB = /\b(maqsadim|farzandim|avlodim|qadim|odim|xodim|hamdim|ustodim)\b/g;
// Orzu mayli: "orzu", "qani endi", "-sa(m) edi", "bir kun", "qachondir", "xohlayman/istayman"
const DREAM = rx(
  `orzu|qani endi|\\p{L}+(sam|sak|sa) edi|bir kun(i)?\\b|qachondir|armon|xayolim|xohlayman|xohlardim|istayman|istardim|niyat qilganman|kelajakda`,
);
// Reja mayli: aniq muddat yoki reja so'zi
const DEADLINE = /\d+\s*(yil|oy|hafta|kun)(da|gacha|ichida)|\b(bu|shu|keyingi|kelasi)\s+(yil|oy|hafta)|yil oxiri|\d{4}\s*-?\s*yil|gacha\b/;
const PLAN = /maqsad|reja|rejalashtir|\bniyatim\b|\bkerak\b|\bshart\b|moqchi(man|miz)|maqchiman/;

export function analyzeUz(text: string): UzAnalysis {
  const t = normUz(text);
  const v = t.replace(NOT_VERB, " ");
  const deadline = DEADLINE.test(t);
  const isPast = PAST.test(v) && !/qilganman orzu|orzu qilganman/.test(t);
  const isPresent = PRESENT.test(v) || HABITUAL.test(v) || ROUTINE.test(v);
  const isFuture = !ROUTINE.test(v) && (FUTURE_VERB.test(v.replace(HABITUAL, " ")) || /kelajakda|keyinchalik/.test(v));
  // "Orzuim amalga oshdi", "iPhone oldim" — erishilgan
  const achieved = isPast && !/xohlayman|istayman|moqchiman/.test(t);
  const tense: Tense | null = isPast ? "otgan" : isFuture ? "kelajak" : isPresent ? "hozir" : null;
  const mood: Mood | null = DREAM.test(t) ? "orzu" : PLAN.test(t) || (deadline && isFuture) ? "reja" : tense ? "fakt" : null;
  return { tense, mood, achieved, deadline };
}

/** Bu gap kelajakka tegishlimi (orzu, maqsad, reja)? Erishilgan narsa kelajak emas. */
export function isFutureTalk(text: string): boolean {
  const a = analyzeUz(text);
  if (a.achieved) return false;
  return a.tense === "kelajak" || a.mood === "orzu" || a.mood === "reja";
}

/** LLM'ga beriladigan qisqa ishora */
export function hintFor(text: string): string {
  const a = analyzeUz(text);
  const parts = [
    a.tense ? `zamon: ${a.tense === "otgan" ? "o'tgan" : a.tense}` : null,
    a.mood ? `mayl: ${a.mood}` : null,
    a.achieved ? "erishilgan narsa" : null,
    a.deadline ? "muddat aytilgan" : null,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "aniq emas";
}
