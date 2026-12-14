import "server-only";
import { generateText, isStepCount, tool, type ModelMessage } from "ai";
import { todayISO } from "@/lib/format";
import { applyIntent } from "./apply";
import { linkGoal, parseDemo } from "./demo";
import { intentDescriptions, intentSchemas, type Intent, type IntentType } from "./intents";
import type { ModelKey } from "./models";
import { languageModel } from "./providers";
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

function systemPrompt(goals: { id: string; title: string }[]) {
  return [
    "Sen foydalanuvchining shaxsiy hayot paneli yordamchisisan. Foydalanuvchi chatga o'z hayoti haqida yozadi:",
    "pul, omonat, xarajat, daromad, maqsad, ko'nikma, g'oya, loyiha, orzu. Har bir faktni mos tool bilan yoz.",
    "Bitta xabarda bir nechta fakt bo'lsa, har biri uchun alohida tool chaqir. Summalarni raqamga aylantir",
    "(masalan '1 mln' = 1000000). Valyuta aytilmasa UZS. Taxmin qilma: fakt bo'lmasa tool chaqirma,",
    "qisqa savol ber. Agar yangi narsa maqsadga xizmat qilsa, goalId ni quyidagi ro'yxatdan qo'y.",
    `Bugungi sana: ${todayISO()}.`,
    goals.length
      ? `Mavjud maqsadlar:\n${goals.map((g) => `- ${g.id}: ${g.title}`).join("\n")}`
      : "Hozircha maqsadlar yo'q.",
    "Orzu va maqsadlar uchun visual maydoniga aytilgan narsaga mos 3D maketni tanla (iPhone → telefon).",
    "Foydalanuvchi faqat 'Mening orzularim bor' desa, tool chaqirma: orzularini aytishini so'ra.",
    "Oxirida o'zbek tilida (lotin) 1-2 gapli javob yoz: nima yozilganini va olamda nima qurilganini ayt.",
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
    const intents = parseDemo(opts.text, ctx);
    const goalId = linkGoal(opts.text, opts.goals);
    for (const i of intents) {
      if (goalId && "goalId" in intentSchemas[i.type].shape) Object.assign(i.data, { goalId });
      await save(i);
    }
    const zone = zoneHint(opts.text);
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
    system: systemPrompt(opts.goals),
    messages: [...opts.history, { role: "user", content: opts.text }],
    tools,
    stopWhen: isStepCount(5),
  });

  return { built, reply: result.text.trim() || "Yozib qo'ydim." };
}
