"use server";

import { and, eq, not } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { goals } from "@/db/schema";
import { requireUser } from "@/lib/dal";
import { parseForm, type ActionState } from "@/lib/forms";
import { readId } from "@/lib/owned";

const schema = z.object({
  title: z.string("Maqsadni kiriting").trim().min(1).max(200),
  description: z.string().trim().max(5000).optional(),
  horizon: z.enum(["qisqa", "orta", "uzoq"]).default("orta"),
  targetDate: z.iso.date("Sana noto'g'ri").optional(),
});

const path = "/panel/maqsadlar";

export async function createGoal(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { data, error } = parseForm(schema, fd);
  if (!data) return { error };
  await db.insert(goals).values({ ...data, userId: user.id });
  revalidatePath(path);
  return { ok: true };
}

export async function toggleGoal(fd: FormData) {
  const user = await requireUser();
  const id = readId(fd);
  if (!id) return;
  await db
    .update(goals)
    .set({ done: not(goals.done) })
    .where(and(eq(goals.id, id), eq(goals.userId, user.id)));
  revalidatePath(path);
}

export async function deleteGoal(fd: FormData) {
  const user = await requireUser();
  const id = readId(fd);
  if (!id) return;
  await db.delete(goals).where(and(eq(goals.id, id), eq(goals.userId, user.id)));
  revalidatePath(path);
}
