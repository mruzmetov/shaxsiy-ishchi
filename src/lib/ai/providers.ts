import "server-only";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { MODEL_LABELS, type ModelKey, type ModelOption } from "./models";

const env = process.env;

const hasKey: Record<ModelKey, () => boolean> = {
  claude: () => Boolean(env.ANTHROPIC_API_KEY),
  gpt: () => Boolean(env.OPENAI_API_KEY),
  gemini: () => Boolean(env.GOOGLE_GENERATIVE_AI_API_KEY),
  demo: () => true,
};

export function modelOptions(): ModelOption[] {
  return (Object.keys(MODEL_LABELS) as ModelKey[]).map((key) => ({
    key,
    label: MODEL_LABELS[key],
    available: hasKey[key](),
  }));
}

/** Kaliti bor birinchi haqiqiy model, bo'lmasa demo. */
export function defaultModel(): ModelKey {
  return modelOptions().find((m) => m.available && m.key !== "demo")?.key ?? "demo";
}

export function languageModel(key: Exclude<ModelKey, "demo">) {
  switch (key) {
    case "claude":
      return anthropic(env.CLAUDE_MODEL || "claude-sonnet-5-5");
    case "gpt":
      return openai(env.OPENAI_MODEL || "gpt-6.2-astra");
    case "gemini":
      return google(env.GEMINI_MODEL || "gemini-4-argon");
  }
}

export const canTranscribe = () => Boolean(env.OPENAI_API_KEY);

export const transcriptionModel = () =>
  openai.transcription(env.OPENAI_TRANSCRIBE_MODEL || "gpt-4o-transcribe");

export const isAvailable = (key: ModelKey) => hasKey[key]();
