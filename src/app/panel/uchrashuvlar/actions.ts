"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { meetings } from "@/db/schema";
import { requireUser } from "@/lib/dal";
import { parseForm, type ActionState } from "@/lib/forms";
import { readId } from "@/lib/owned";

const schema = z.object({
  title: z.string("Mavzuni kiriting").trim().min(1).max(200),
  withWhom: z.string().trim().max(200).optional(),
  location: z.string().trim().max(200).optional(),
  // datetime-local qiymati Toshkent vaqti (UTC+5) deb qabul qilinadi
  startsAt: z
    .string("Vaqtni kiriting")
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Vaqt noto'g'ri")
    .transform((v) => new Date(`${v}:00+05:00`)),
  notes: z.string().trim().max(5000).optional(),
});

const path = "/panel/uchrashuvlar";

export async function createMeeting(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { data, error } = parseForm(schema, fd);
  if (!data) return { error };
  await db.insert(meetings).values({ ...data, userId: user.id });
  revalidatePath(path);
  return { ok: true };
}

export async function deleteMeeting(fd: FormData) {
  const user = await requireUser();
  const id = readId(fd);
  if (!id) return;
  await db.delete(meetings).where(and(eq(meetings.id, id), eq(meetings.userId, user.id)));
  revalidatePath(path);
}
