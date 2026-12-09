"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { requireUser } from "@/lib/dal";
import { parseForm, type ActionState } from "@/lib/forms";
import { readId } from "@/lib/owned";

const schema = z.object({
  title: z.string("Nomini kiriting").trim().min(1).max(200),
  description: z.string().trim().max(5000).optional(),
  status: z.enum(["rejada", "jarayonda", "tugallangan"]).default("rejada"),
});

const path = "/panel/loyihalar";

export async function createProject(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { data, error } = parseForm(schema, fd);
  if (!data) return { error };
  await db.insert(projects).values({ ...data, userId: user.id });
  revalidatePath(path);
  return { ok: true };
}

export async function setProjectStatus(fd: FormData) {
  const user = await requireUser();
  const id = readId(fd);
  const status = z.enum(["rejada", "jarayonda", "tugallangan"]).safeParse(fd.get("status"));
  if (!id || !status.success) return;
  await db
    .update(projects)
    .set({ status: status.data })
    .where(and(eq(projects.id, id), eq(projects.userId, user.id)));
  revalidatePath(path);
}

export async function deleteProject(fd: FormData) {
  const user = await requireUser();
  const id = readId(fd);
  if (!id) return;
  await db.delete(projects).where(and(eq(projects.id, id), eq(projects.userId, user.id)));
  revalidatePath(path);
}
