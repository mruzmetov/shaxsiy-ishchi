import type { z } from "zod";

export type ActionState = { error?: string; ok?: boolean } | undefined;

/** FormData'ni zod sxemasi bilan tekshiradi; bo'sh maydonlar undefined bo'ladi. */
export function parseForm<T extends z.ZodType>(schema: T, fd: FormData) {
  const raw: Record<string, unknown> = {};
  for (const [k, v] of fd.entries()) {
    if (k.startsWith("$")) continue; // React ichki maydonlari
    raw[k] = typeof v === "string" && v.trim() === "" ? undefined : v;
  }
  const res = schema.safeParse(raw);
  if (res.success) return { data: res.data as z.infer<T> };
  return { error: res.error.issues[0]?.message ?? "Ma'lumot noto'g'ri" };
}
