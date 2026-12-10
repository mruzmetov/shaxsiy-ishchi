import { transcribe } from "ai";
import { getCurrentUser } from "@/lib/dal";
import { canTranscribe, transcriptionModel } from "@/lib/ai/providers";
import { getQuota } from "@/lib/billing";

const MAX_BYTES = 10 * 1024 * 1024;

/** Ovozni matnga aylantirish (OpenAI transcription, o'zbek tili). */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Kirish talab qilinadi" }, { status: 401 });
  if (!canTranscribe()) return Response.json({ error: "Ovoz xizmati ulanmagan" }, { status: 501 });

  // Ovoz ham pullik API: xabar limiti tugagan bo'lsa ishlamaydi
  if ((await getQuota(user.id)).left <= 0) {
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
