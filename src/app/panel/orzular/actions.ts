"use server";

import { and, eq, not } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { dreams } from "@/db/schema";
import { requireUser } from "@/lib/dal";
import { parseForm, type ActionState } from "@/lib/forms";
import { readId } from "@/lib/owned";

const schema = z.object({
  title: z.string("Orzuni kiriting").trim().min(1).max(200),
  description: z.string().trim().max(5000).optional(),
  category: z.string().trim().max(60).optional(),
});

const path = "/panel/orzular";

export async function createDream(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { data, error } = parseForm(schema, fd);
  if (!data) return { error };
  await db.insert(dreams).values({ ...data, userId: user.id });
  revalidatePath(path);
  return { ok: true };
}

export async function toggleDream(fd: FormData) {
  const user = await requireUser();
  const id = readId(fd);
  if (!id) return;
  await db
    .update(dreams)
    .set({ achieved: not(dreams.achieved) })
    .where(and(eq(dreams.id, id), eq(dreams.userId, user.id)));
  revalidatePath(path);
}

export async function deleteDream(fd: FormData) {
  const user = await requireUser();
  const id = readId(fd);
  if (!id) return;
  await db.delete(dreams).where(and(eq(dreams.id, id), eq(dreams.userId, user.id)));
  revalidatePath(path);
}
