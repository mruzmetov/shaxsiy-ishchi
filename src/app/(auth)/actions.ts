"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { parseForm, type ActionState } from "@/lib/forms";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, destroySession } from "@/lib/session";

const email = z.email("Email noto'g'ri").trim().toLowerCase();

const registerSchema = z.object({
  name: z.string("Ismingizni kiriting").trim().min(2, "Ism kamida 2 harf").max(80),
  email,
  password: z
    .string("Parol kiriting")
    .min(10, "Parol kamida 10 belgidan iborat bo'lsin")
    .max(200),
});

const loginSchema = z.object({ email, password: z.string("Parol kiriting").max(200) });

// Mavjud bo'lmagan email uchun ham parol tekshiruvi bajariladi,
// shunda javob vaqtidan qaysi email ro'yxatdan o'tganini bilib bo'lmaydi.
let dummyHash: Promise<string> | undefined;

export async function register(_: ActionState, fd: FormData): Promise<ActionState> {
  const { data, error } = parseForm(registerSchema, fd);
  if (!data) return { error };

  const existing = await db.query.users.findFirst({ where: eq(users.email, data.email) });
  if (existing) return { error: "Bu email bilan ro'yxatdan o'tilgan" };

  const [user] = await db
    .insert(users)
    .values({ name: data.name, email: data.email, passwordHash: await hashPassword(data.password) })
    .returning({ id: users.id });
  await createSession(user.id);
  redirect("/panel");
}

export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  const { data, error } = parseForm(loginSchema, fd);
  if (!data) return { error };

  const user = await db.query.users.findFirst({ where: eq(users.email, data.email) });
  dummyHash ??= hashPassword("dummy-password-for-timing");
  const ok = await verifyPassword(user?.passwordHash ?? (await dummyHash), data.password);
  if (!user || !ok) return { error: "Email yoki parol noto'g'ri" };

  await createSession(user.id);
  redirect("/panel");
}

export async function logout() {
  await destroySession();
  redirect("/kirish");
}
