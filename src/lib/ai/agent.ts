import "server-only";
import { generateText, isStepCount, tool, type ModelMessage } from "ai";
import { todayISO } from "@/lib/format";
import { applyIntent } from "./apply";
import { linkGoal, parseDemo } from "./demo";
import { intentDescriptions, intentSchemas, type Intent, type IntentType } from "./intents";
import type { ModelKey } from "./models";
import { languageModel } from "./providers";
import { hintFor, toLatin } from "./uz";
import { MODEL_LABELS_3D, pickModel } from "@/lib/world/models";
import { zoneHint } from "@/lib/world/types";

export type AgentResult = { reply: string; built: string[] };

const BUILT_TEXT: Record<IntentType, string> = {
  omonat: "bank",
  tranzaksiya: "moliya binosi",
  maqsad: "maqsad maketi",
  konikma: "akademiya",
  goya: "g'oya chirog'i",
  loyiha: "ustaxona",
  orzu: "orzu maketi",
};

function systemPrompt(goals: { id: string; title: string }[], hint: string) {
  return [
    "Sen foydalanuvchining shaxsiy hayot paneli yordamchisisan. Foydalanuvchi o'zbekcha (lotin yoki kirill, ko'pincha ovozdan",
    "matnga o'girilgan, xatolar bilan) o'z hayoti haqida yozadi. Har bir faktni mos tool bilan yoz: maydonda 3D obyekt quriladi.",
    "",
    "ASOSIY QOIDA: hozirgi hayot YERDA, kelajak BULUTLARDA.",
    "- Yer (hozir/o'tgan): omonat, daromad/xarajat, ko'nikma, boshlangan yoki tugagan loyiha, erishilgan orzu.",
    "- Bulut (kelajak): orzu, maqsad, g'oya, rejadagi loyiha.",
    "Zamon va maylni fe'ldan aniqla:",
    "- O'tgan zamon (-dim, -di, -ganman, 'oldim', 'bitirdim', 'amalga oshdi') = fakt yoki erishilgan narsa.",
    "- Hozirgi (-yapman, -moqdaman, 'bilaman', 'bor', 'har kuni ...') = hozirgi holat.",
    "- Kelajak (-aman/-yman, -moqchiman, '-ishim kerak', 'bir kun', 'kelajakda') = orzu yoki maqsad.",
    "Orzu yoki maqsad? Aniq muddat, raqamli natija yoki 'maqsadim/rejam' bo'lsa maqsad. Istak, muddatsiz kelajak,",
    "'qani endi ... bo'lsa edi', '...ni xohlayman', 'bir kun', 'orzuim' bo'lsa orzu.",
    "",
    "Misollar:",
    "- 'iPhone 18 Pro Max olaman' → orzu {title: 'iPhone 18 Pro Max', visual: telefon}",
    "- 'Qani endi Teslam bo'lsa edi' → orzu {title: 'Tesla', visual: mashina}",
    "- '3 yilda o'z uyimni quraman' → maqsad {title: 'O'z uyimni qurish', horizon: orta, visual: uy}",
    "- 'Ingliz tilini o'rganishim kerak, IELTS 7' → maqsad {title: 'IELTS 7', visual: diplom}",
    "- 'Yangi iPhone sotib oldim' (narxsiz) → orzu {title: 'iPhone', achieved: true, visual: telefon}",
    "- 'iPhone'ga 15 mln to'ladim' → tranzaksiya xarajat 15000000 + orzu {achieved: true, visual: telefon}",
    "- 'Python ni yaxshi bilaman' → konikma {name: 'Python', level: 4}; 'React o'rganyapman' → konikma level 2",
    "- 'Kapitalbankka 5 mln omonat qo'ydim' → omonat {bank: 'Kapitalbank', amount: 5000000}",
    "- 'Har kuni zalga boraman' → hozirgi odat, kelajak emas: tool chaqirma yoki ko'nikma/sport sifatida so'ra",
    "",
    "Bitta xabarda bir nechta fakt bo'lsa, har biri uchun alohida tool chaqir. Summalarni raqamga aylantir",
    "('1 mln' = 1000000, '500 ming' = 500000). Valyuta aytilmasa UZS. Taxmin qilma: fakt bo'lmasa tool chaqirma,",
    "qisqa savol ber. Agar yangi narsa maqsadga xizmat qilsa ('uy uchun omonat'), goalId ni ro'yxatdan qo'y.",
    "Orzu va maqsadlar uchun visual maydoniga eng mos 3D maketni tanla; mos kelmasa bo'sh qoldir.",
    "Foydalanuvchi faqat 'Mening orzularim bor' desa, tool chaqirma: orzularini aytishini so'ra.",
    `Bugungi sana: ${todayISO()}.`,
    goals.length
      ? `Mavjud maqsadlar:\n${goals.map((g) => `- ${g.id}: ${g.title}`).join("\n")}`
      : "Hozircha maqsadlar yo'q.",
    `Oxirgi xabar uchun qoidaviy tahlil ishorasi (xato bo'lishi mumkin, o'zing tekshir): ${hint}.`,
    "Oxirida o'zbek tilida (lotin) 1-2 gapli javob yoz: nima yozilganini va maydonda nima qurilganini ayt.",
  ].join("\n");
}

/**
 * Bitta LLM + tool calling. Har bir ma'lumot turi alohida tool; tool'lar
 * foydalanuvchi id'sini yopilma (closure) orqali oladi, model uni o'zgartira olmaydi.
 */
export async function runAgent(opts: {
  userId: string;
  model: ModelKey;
  text: string;
  history: ModelMessage[];
  goals: { id: string; title: string }[];
}): Promise<AgentResult> {
  const built: string[] = [];
  const text = toLatin(opts.text);
  const save = async (intent: Intent) => {
    const key = await applyIntent(opts.userId, intent);
    built.push(key);
    return { ok: true, built: BUILT_TEXT[intent.type] };
  };

  if (opts.model === "demo") {
    // Oldingi xabar "Mening orzularim bor" bo'lsa, bu xabardagi "...olaman" ham orzu
    // Oxirgi bir necha xabardan soha ishorasini topamiz ("orzularim bor" → keyingi gaplar ham orzu)
    const prevZone = [...opts.history]
      .slice(-8)
      .reverse()
      .filter((m) => m.role === "user" && typeof m.content === "string")
      .map((m) => zoneHint(m.content as string))
      .find(Boolean);
    const ctx = prevZone === "orzular" ? "orzu" : prevZone === "maqsadlar" ? "maqsad" : null;
    const intents = parseDemo(text, ctx);
    const goalId = linkGoal(text, opts.goals);
    for (const i of intents) {
      if (goalId && "goalId" in intentSchemas[i.type].shape) Object.assign(i.data, { goalId });
      await save(i);
    }
    const zone = zoneHint(text);
    if (!intents.length && (zone === "orzular" || zone === "maqsadlar")) {
      return {
        built,
        reply:
          zone === "orzular"
            ? "Orzular oroli bulutlar orasida tayyor. Endi orzularingizni ayting, masalan: \"iPhone 18 Pro Max olaman\" yoki \"Yaponiyaga sayohat qilaman\"."
            : "Maqsadlar cho'qqisi tayyor. Maqsadlaringizni ayting, masalan: \"3 yilda uy quraman\".",
      };
    }
    if (!intents.length) {
      return {
        built,
        reply:
          "Demo rejim bu gapni tushunmadi. Masalan: \"Kapitalbankka 1 mln so'm omonat qo'ydim\", \"Taksiga 30 ming to'ladim\", \"3 yilda uy olmoqchiman\". To'liq tushunish uchun Claude yoki ChatGPT kalitini ulang.",
      };
    }
    return {
      built,
      reply: `Yozib qo'ydim. Olamda paydo bo'ldi: ${intents
        .map((i) => {
          const m = "title" in i.data ? pickModel(i.data.title) : undefined;
          if (i.type === "orzu" && i.data.achieved) return `${i.data.title} (erishilganlar zonasida, tabriklayman!)`;
          return m && (i.type === "orzu" || i.type === "maqsad")
            ? `${i.data.title} (${MODEL_LABELS_3D[m].toLowerCase()} maketi)`
            : BUILT_TEXT[i.type];
        })
        .join(", ")}.`,
    };
  }

  const tools = Object.fromEntries(
    (Object.keys(intentSchemas) as IntentType[]).map((type) => [
      type,
      tool({
        description: intentDescriptions[type],
        inputSchema: intentSchemas[type],
        execute: (data: Intent["data"]) => save({ type, data } as Intent),
      }),
    ]),
  );

  const result = await generateText({
    model: languageModel(opts.model),
    system: systemPrompt(opts.goals, hintFor(text)),
    messages: [...opts.history, { role: "user", content: text }],
    tools,
    stopWhen: isStepCount(5),
  });

  return { built, reply: result.text.trim() || "Yozib qo'ydim." };
}
