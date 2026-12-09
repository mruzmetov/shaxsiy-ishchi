"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { requireUser } from "@/lib/dal";
import { parseForm, type ActionState } from "@/lib/forms";
import { readId } from "@/lib/owned";

const schema = z.object({
  kind: z.enum(["daromad", "xarajat"], "Turini tanlang"),
  amount: z.coerce
    .number("Summani kiriting")
    .positive("Summa musbat bo'lsin")
    .max(1e13)
    .transform((n) => n.toFixed(2)),
  currency: z.enum(["UZS", "USD", "EUR", "RUB"]).default("UZS"),
  category: z.string().trim().max(60).optional(),
  note: z.string().trim().max(500).optional(),
  occurredOn: z.iso.date("Sana noto'g'ri"),
});

const path = "/panel/moliya";

export async function createTransaction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { data, error } = parseForm(schema, fd);
  if (!data) return { error };
  await db.insert(transactions).values({ ...data, userId: user.id });
  revalidatePath(path);
  return { ok: true };
}

export async function deleteTransaction(fd: FormData) {
  const user = await requireUser();
  const id = readId(fd);
  if (!id) return;
  await db
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, user.id)));
  revalidatePath(path);
}
