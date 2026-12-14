import type { Intent } from "./intents";

/**
 * Kalitsiz "demo" rejim: oddiy qoidalar bilan o'zbekcha matndan ma'lumot ajratadi.
 * Haqiqiy LLM ulanmaganda ham butun zanjirni (chat → bino) sinab ko'rish uchun.
 * Har bir gapdan ko'pi bilan bitta niyat chiqaradi.
 */
const norm = (s: string) => s.toLowerCase().replace(/[ʻʼ’‘`´]/g, "'");

const MULT: [RegExp, number][] = [
  [/^(mlrd|milliard)/, 1e9],
  [/^(mln|million|millon)/, 1e6],
  [/^(ming|k\b)/, 1e3],
];

export function parseAmount(raw: string): { amount: number; currency: "UZS" | "USD" | "EUR" | "RUB" } | null {
  const t = norm(raw);
  const m = t.match(/(\$\s*)?(\d[\d\s]*(?:[.,]\d+)?)\s*(mlrd|milliard|mln|million|millon|ming|k\b)?\s*(so'm|som|sum|uzs|\$|dollar|usd|evro|yevro|euro|eur|€|rubl|rub|₽)?/);
  if (!m || !m[2]) return null;
  let n = Number(m[2].replace(/\s+/g, "").replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return null;
  const word = m[3] ?? "";
  for (const [re, k] of MULT) if (re.test(word)) n *= k;
  const cur = m[1] ? "$" : (m[4] ?? "");
  const currency = /\$|dollar|usd/.test(cur)
    ? "USD"
    : /evro|euro|eur|€/.test(cur)
      ? "EUR"
      : /rub|₽/.test(cur)
        ? "RUB"
        : "UZS";
  return { amount: Math.round(n * 100) / 100, currency };
}

const EXPENSE_CATS: [string, RegExp][] = [
  ["oziq-ovqat", /non|go'sht|bozor|oziq|ovqat|restoran|kafe|tushlik|supermarket|meva/],
  ["transport", /taksi|benzin|metro|avtobus|yo'l kira|yoqilg'i|mashina/],
  ["kommunal", /svet|elektr|gaz|suv|kommunal|internet|telefon/],
  ["kiyim", /kiyim|poyabzal|ko'ylak|shim/],
  ["ta'lim", /kurs|kitob|o'qish|kontrakt|repetitor/],
  ["sog'liq", /dori|shifokor|klinika|kasalxona|tish/],
  ["uy", /ijara|kvartira|uy uchun|mebel|remont|ta'mir/],
];

// "iPhone" kabi nomlarni buzmaslik: ikkinchi harf katta bo'lsa tegmaymiz
const capital = (s: string) => (!s || /^\p{Ll}\p{Lu}/u.test(s) ? s : s[0].toUpperCase() + s.slice(1));

const FUTURE =
  /(sotib olaman|olaman|olish|qilaman|qilish|boraman|borish|quraman|qurish|bo'laman|bo'lish|erishaman|erishish|topaman|ochaman|ochish|o'rganaman|yutaman|yutish|ko'raman|ko'rish|uchaman|tugataman|kiraman)([^\p{L}]|$)/u;
// "olish/qilish" fe'llarini olib tashlaymiz: "iPhone olaman" → "iPhone", "Uy qurish" o'zgarmaydi
const VERB_TAIL = /\s+(ni\s+)?(sotib olaman|sotib olish|olaman|olish|qilaman|qilish)$/iu;

/** "Orzularim: iPhone olish, Yaponiyaga borish va uy qurish" → alohida bandlar */
function listItems(raw: string): string[] {
  const after = raw.match(/(?::|\bbor\b|\bbular\b)\s*(.+)$/iu)?.[1] ?? "";
  return after
    .replace(/^[:\s-]+/, "")
    .split(/\s*(?:,|;|\bva\b|\bhamda\b)\s*/iu)
    .map((x) => x.replace(/[.!]+$/, "").trim())
    .filter((x) => x.length > 1);
}

const itemTitle = (x: string) => capital(x.replace(VERB_TAIL, "").trim()).slice(0, 120);

function cleanTitle(raw: string, strip: RegExp) {
  const s = raw
    .replace(strip, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s:,.-]+|[\s:,.!-]+$/g, "")
    .trim();
  return capital(s).slice(0, 120);
}

function bankName(raw: string) {
  const m = raw.match(/([\p{L}'-]+)\s*bank/iu);
  if (!m) return "Bank";
  const name = m[1].replace(/^(bank)$/i, "");
  if (!name || /^(ga|da|ka|ning)$/i.test(name)) return "Bank";
  const word = /bank$/i.test(m[0].replace(/\s/g, "")) ? m[0].replace(/\s+/g, "") : name;
  return capital(word.replace(/(ga|ka|da|ning|dagi)$/i, "")).slice(0, 80);
}

function horizon(t: string): "qisqa" | "orta" | "uzoq" {
  const y = t.match(/(\d+)\s*yil/);
  if (y) return Number(y[1]) <= 1 ? "qisqa" : Number(y[1]) <= 3 ? "orta" : "uzoq";
  if (/oy|hafta|bu yil|shu yil/.test(t)) return "qisqa";
  if (/kelajakda|umr|hayotim/.test(t)) return "uzoq";
  return "orta";
}

function skillLevel(t: string) {
  const n = t.match(/(\d)\s*\/\s*5|daraja(?:si|m)?\s*(\d)|(\d)\s*-?\s*daraja/);
  const v = n ? Number(n[1] ?? n[2] ?? n[3]) : NaN;
  if (v >= 1 && v <= 5) return v;
  if (/ekspert|professional|mukammal/.test(t)) return 5;
  if (/yaxshi|erkin/.test(t)) return 4;
  if (/o'rta/.test(t)) return 3;
  if (/boshlang'ich|endi|yangi/.test(t)) return 1;
  return 2;
}

export function parseDemo(text: string, initialCtx: "orzu" | "maqsad" | null = null): Intent[] {
  const out: Intent[] = [];
  // Oldingi gap "orzularim..." bo'lsa, keyingi "...olaman" gaplari ham orzu hisoblanadi
  let ctx = initialCtx;
  for (const sentence of text.split(/(?<=[.!?\n])\s+/)) {
    const raw = sentence.trim();
    if (!raw) continue;
    const t = norm(raw);
    const money = parseAmount(raw);
    // "iPhone 18" dagi 18 pul emas: pul faqat valyuta yoki "mln/ming" bilan aytilganda
    const isMoney = Boolean(money) && /so'm|\bsom\b|\bsum\b|\$|dollar|usd|evro|euro|rubl|mln|million|ming|mlrd|milliard/.test(t);
    const listKind = /orzu/.test(t) ? "orzu" : /maqsad|rejalar/.test(t) ? "maqsad" : null;
    const items = listKind ? listItems(raw) : [];

    if (listKind && (items.length > 1 || (items.length === 1 && /:/.test(raw)))) {
      ctx = listKind;
      for (const it of items) {
        out.push(
          listKind === "orzu"
            ? { type: "orzu", data: { title: itemTitle(it) } }
            : { type: "maqsad", data: { title: itemTitle(it), horizon: horizon(norm(it)) } },
        );
      }
    } else if (listKind && /\bbor\b|ko'p|quyidagi|shunday/.test(t) && items.length === 0) {
      // "Mening shunday orzularim bor" → keyingi gaplar shu turga tegishli
      ctx = listKind;
    } else if (!isMoney && ctx && FUTURE.test(t)) {
      out.push(
        ctx === "orzu"
          ? { type: "orzu", data: { title: itemTitle(raw.replace(/[.!]+$/, "")) } }
          : { type: "maqsad", data: { title: itemTitle(raw.replace(/[.!]+$/, "")), horizon: horizon(t) } },
      );
    } else if (money && /omonat|depozit|jamg'arma|bankka|bankda|bankiga|bankida/.test(t)) {
      const rate = t.match(/(\d+(?:[.,]\d+)?)\s*%/);
      out.push({
        type: "omonat",
        data: {
          bank: bankName(raw),
          ...money,
          rate: rate ? Number(rate[1].replace(",", ".")) : undefined,
          note: raw.slice(0, 300),
        },
      });
    } else if (money && /maosh|oylik|daromad|ish haqi|topdim|tushdi|gonorar|ishlab topdim|bonus/.test(t)) {
      out.push({
        type: "tranzaksiya",
        data: {
          kind: "daromad",
          ...money,
          category: /maosh|oylik|ish haqi/.test(t) ? "maosh" : /bonus/.test(t) ? "bonus" : "qo'shimcha daromad",
          note: raw.slice(0, 300),
        },
      });
    } else if (money && /xarajat|harajat|sarf|to'ladim|sotib oldim|oldim|ketdi|berdim|xarid/.test(t)) {
      const cat = EXPENSE_CATS.find(([, re]) => re.test(t))?.[0] ?? "boshqa";
      out.push({ type: "tranzaksiya", data: { kind: "xarajat", ...money, category: cat, note: raw.slice(0, 300) } });
    } else if (/orzu/.test(t)) {
      out.push({ type: "orzu", data: { title: cleanTitle(raw, /\b(mening|orzuim|orzum|orzuyim|orzu|bu)\b/giu) } });
    } else if (/loyiha|proyekt|startap|startup/.test(t)) {
      const status = /tugatdim|yakunladim|tugadi|topshirdim/.test(t)
        ? "tugallangan"
        : /boshladim|ishlayapman|qilyapman|jarayonda/.test(t)
          ? "jarayonda"
          : "rejada";
      out.push({
        type: "loyiha",
        data: { title: cleanTitle(raw, /\b(yangi|loyiha(m|ni|si)?|proyekt|boshladim|tugatdim|yakunladim)\b/giu), status },
      });
    } else if (/o'rgandim|o'rganyapman|o'rganmoqdaman|bilaman|ko'nikma|o'zlashtirdim|sertifikat/.test(t)) {
      out.push({
        type: "konikma",
        data: {
          name: cleanTitle(
            raw,
            /\b(men|ko'nikma(m)?|yaxshi|erkin|o'rta|boshlang'ich|darajada|daraja(si|m)?|ni|bilaman|o'rgandim|o'rganyapman|o'rganmoqdaman|o'zlashtirdim|\d\s*\/\s*5)\b/giu,
          ),
          level: skillLevel(t),
        },
      });
    } else if (/maqsad|reja|xohlayman|istayman|moqchiman|kerak/.test(t) || (!isMoney && FUTURE.test(t))) {
      out.push({
        type: "maqsad",
        data: {
          title: itemTitle(cleanTitle(raw, /\b(mening|maqsadim|maqsad(im)?|rejam|reja)\b/giu)),
          horizon: horizon(t),
        },
      });
    } else if (/g'oya|fikr|idea|ide\b/.test(t)) {
      out.push({ type: "goya", data: { title: cleanTitle(raw, /\b(yangi|g'oya(m)?|fikr(im)?|idea|ide)\b/giu) } });
    }
  }
  return out.filter((i) => !("title" in i.data) || i.data.title.length > 0);
}

const STOP = new Set([
  "va", "bilan", "uchun", "men", "mening", "maqsad", "maqsadim", "yil", "yilda", "yilgacha", "oy", "sotib",
  "olish", "qilish", "bo'lish", "qo'ydim", "so'm", "ga", "da", "ni", "bu", "shu", "yangi", "kerak",
]);
const words = (s: string) =>
  norm(s)
    .split(/[^\p{L}\p{N}']+/u)
    .filter((w) => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w));

/**
 * Demo rejimda yangi yozuvni mavjud maqsadga bog'lash: matnda "… uchun" bo'lsa va
 * maqsad nomidagi so'z (yoki uning o'zagi) shu yerda uchrasa. Haqiqiy LLM buni o'zi qiladi.
 */
export function linkGoal(text: string, goals: { id: string; title: string }[]): string | undefined {
  const t = norm(text);
  if (!/uchun/.test(t)) return undefined;
  const tw = words(text);
  let best: { id: string; score: number } | undefined;
  for (const g of goals) {
    const score = words(g.title).filter((gw) => tw.some((w) => w === gw || (gw.length >= 3 && w.startsWith(gw)))).length;
    if (score > 0 && (!best || score > best.score)) best = { id: g.id, score };
  }
  return best?.id;
}
