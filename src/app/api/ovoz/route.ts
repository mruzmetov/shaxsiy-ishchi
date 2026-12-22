import { transcribe } from "ai";
import { getCurrentUser } from "@/lib/dal";
import { canTranscribe, transcriptionModel } from "@/lib/ai/providers";
import { getQuota } from "@/lib/billing";

// Vercel funksiyasi 4.5 MB dan katta so'rovni qabul qilmaydi (opus formatida bu o'nlab daqiqa ovoz)
const MAX_BYTES = 4 * 1024 * 1024;

/** Ovozni matnga aylantirish (OpenAI transcription, o'zbek tili). */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Kirish talab qilinadi" }, { status: 401 });
  // Server transkripsiyasi Premium imkoniyati va pullik API: limit tugagan bo'lsa ishlamaydi
  const quota = await getQuota(user.id);
  if (!canTranscribe(quota.premium)) {
    return Response.json({ error: "Server orqali ovoz faqat Premium uchun" }, { status: 403 });
  }
  if (quota.left <= 0) {
    return Response.json({ error: "Xabarlar limiti tugagan" }, { status: 402 });
  }

  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return Response.json({ error: "Audio topilmadi" }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) return Response.json({ error: "Audio juda katta" }, { status: 413 });

  try {
    const res = await transcribe({
      model: transcriptionModel(),
      audio: new Uint8Array(await audio.arrayBuffer()),
      providerOptions: { openai: { language: "uz" } },
    });
    return Response.json({ text: res.text });
  } catch (e) {
    console.error("Transkripsiya xatosi", e);
    return Response.json({ error: "Ovozni tanib bo'lmadi" }, { status: 502 });
  }
}
