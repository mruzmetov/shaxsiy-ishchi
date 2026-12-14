"use server";

import { asc, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { chatMessages, goals } from "@/db/schema";
import { runAgent } from "@/lib/ai/agent";
import { isModelKey } from "@/lib/ai/models";
import { isAvailable } from "@/lib/ai/providers";
import { chargeMessage, getQuota, refundMessage, userIsPremium, type Charge } from "@/lib/billing";
import type { Quota } from "@/config/tarif";
import { requireUser } from "@/lib/dal";
import { open, seal } from "@/lib/vault";
import { zoneHint, type Zone } from "@/lib/world/types";

export type ChatState = {
  reply?: string;
  built?: string[];
  error?: string;
  limit?: boolean;
  quota?: Quota;
  /** Gap qaysi sohaga tegishli: sahnada shu orol ochiladi */
  zone?: Zone;
};

const input = z.object({
  text: z.string().trim().min(1, "Xabar bo'sh").max(2000, "Xabar juda uzun"),
  model: z.string().refine(isModelKey, "Model noto'g'ri"),
});

export async function sendMessage(raw: { text: string; model: string }): Promise<ChatState> {
  const user = await requireUser();
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { text, model } = parsed.data;
  if (!isModelKey(model)) return { error: "Model noto'g'ri" };
  if (!isAvailable(model, await userIsPremium(user.id))) {
    return { error: "Bu model mavjud emas: API kalit ulanmagan yoki faqat Premium uchun" };
  }

  // Demo rejim API pul sarflamaydi, shuning uchun limitga kirmaydi
  let charge: Charge | null = null;
  if (model !== "demo") {
    charge = await chargeMessage(user.id);
    if (!charge) {
      return {
        limit: true,
        quota: await getQuota(user.id),
        error: "Bu oygi bepul xabarlar tugadi. Davom etish uchun xabar paketini oling.",
      };
    }
  }

  const [recent, goalList] = await Promise.all([
    db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.userId, user.id))
      .orderBy(desc(chatMessages.createdAt))
      .limit(10),
    db
      .select({ id: goals.id, title: goals.title })
      .from(goals)
      .where(eq(goals.userId, user.id))
      .orderBy(asc(goals.createdAt))
      .limit(50),
  ]);
  const history = recent.reverse().map((m) => ({ role: m.role, content: open(user.id, m.contentEnc) }));

  let result;
  try {
    result = await runAgent({ userId: user.id, model, text, history, goals: goalList });
  } catch (e) {
    console.error("AI xatosi", e);
    if (charge) await refundMessage(user.id, charge);
    return { error: "AI javob bermadi. Birozdan keyin qayta urinib ko'ring yoki boshqa model tanlang." };
  }

  // Ikkala yozuv bitta tranzaksiyada bir xil vaqt olmasligi uchun vaqtni aniq beramiz
  const now = Date.now();
  await db.insert(chatMessages).values([
    { userId: user.id, role: "user", contentEnc: seal(user.id, text), model, createdAt: new Date(now) },
    { userId: user.id, role: "assistant", contentEnc: seal(user.id, result.reply), model, createdAt: new Date(now + 1) },
  ]);
  revalidatePath("/olam");
  return { ...result, zone: zoneHint(text), quota: await getQuota(user.id) };
}
