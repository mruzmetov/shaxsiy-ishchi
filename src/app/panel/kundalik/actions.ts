"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { journalEntries } from "@/db/schema";
import { requireUser } from "@/lib/dal";
import { parseForm, type ActionState } from "@/lib/forms";
import { readId } from "@/lib/owned";
import { seal } from "@/lib/vault";

const schema = z.object({
  entryDate: z.iso.date("Sana noto'g'ri"),
  mood: z.string().trim().max(40).optional(),
  content: z.string("Matn yozing").trim().min(1).max(50000),
});

const path = "/panel/kundalik";

export async function createEntry(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { data, error } = parseForm(schema, fd);
  if (!data) return { error };
  await db.insert(journalEntries).values({
    userId: user.id,
    entryDate: data.entryDate,
    mood: data.mood,
    contentEnc: seal(user.id, data.content),
  });
  revalidatePath(path);
  return { ok: true };
}

export async function deleteEntry(fd: FormData) {
  const user = await requireUser();
  const id = readId(fd);
  if (!id) return;
  await db
    .delete(journalEntries)
    .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, user.id)));
  revalidatePath(path);
}
