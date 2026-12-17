import "server-only";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { MODEL_LABELS, PREMIUM_MODELS, type ModelKey, type ModelOption } from "./models";

const env = process.env;

const hasKey: Record<ModelKey, () => boolean> = {
  haiku: () => Boolean(env.ANTHROPIC_API_KEY),
  claude: () => Boolean(env.ANTHROPIC_API_KEY),
  opus: () => Boolean(env.ANTHROPIC_API_KEY),
  gpt: () => Boolean(env.OPENAI_API_KEY),
  gemini: () => Boolean(env.GOOGLE_GENERATIVE_AI_API_KEY),
  demo: () => true,
};

export const isAvailable = (key: ModelKey, premium: boolean) =>
  hasKey[key]() && (premium || !PREMIUM_MODELS.includes(key));

export function modelOptions(premium: boolean): ModelOption[] {
  return (Object.keys(MODEL_LABELS) as ModelKey[]).map((key) => ({
    key,
    label: MODEL_LABELS[key],
    available: isAvailable(key, premium),
    premiumOnly: PREMIUM_MODELS.includes(key),
  }));
}

/**
 * Boshlang'ich model: bepul tarifda tez va arzon Haiku, Premium'da Sonnet.
 * Kaliti bo'lmasa, kaliti bor birinchi haqiqiy model, u ham bo'lmasa demo.
 */
export function defaultModel(premium: boolean): ModelKey {
  const preferred: ModelKey = premium ? "claude" : "haiku";
  if (isAvailable(preferred, premium)) return preferred;
  return modelOptions(premium).find((m) => m.available && m.key !== "demo")?.key ?? "demo";
}

export function languageModel(key: Exclude<ModelKey, "demo">) {
  switch (key) {
    case "haiku":
      return anthropic(env.CLAUDE_HAIKU_MODEL || "claude-haiku-5-5");
    case "claude":
      return anthropic(env.CLAUDE_MODEL || "claude-sonnet-5-5");
    case "opus":
      return anthropic(env.CLAUDE_OPUS_MODEL || "claude-opus-5-5");
    case "gpt":
      return openai(env.OPENAI_MODEL || "gpt-6.2-astra");
    case "gemini":
      return google(env.GEMINI_MODEL || "gemini-4-argon");
  }
}

/** Server orqali transkripsiya: Premium imkoniyati. Qolganlar brauzerning Web Speech API'sidan foydalanadi. */
export const canTranscribe = (premium: boolean) => premium && Boolean(env.OPENAI_API_KEY);

export const transcriptionModel = () =>
  openai.transcription(env.OPENAI_TRANSCRIBE_MODEL || "gpt-4o-transcribe");

