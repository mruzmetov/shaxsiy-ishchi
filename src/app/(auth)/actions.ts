"use server";

import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { parseForm, type ActionState } from "@/lib/forms";
import { verifyGoogleIdToken, type GoogleProfile } from "@/lib/google";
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
  redirect("/olam");
}

export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  const { data, error } = parseForm(loginSchema, fd);
  if (!data) return { error };

  const user = await db.query.users.findFirst({ where: eq(users.email, data.email) });
  dummyHash ??= hashPassword("dummy-password-for-timing");
  const ok = await verifyPassword(user?.passwordHash ?? (await dummyHash), data.password);
  if (!user || !ok) return { error: "Email yoki parol noto'g'ri" };

  await createSession(user.id);
  redirect("/olam");
}

export async function logout() {
  await destroySession();
  redirect("/kirish");
}

// --- Google bilan kirish (One Tap / tugma) ---

const GOOGLE_NONCE_COOKIE = "g_nonce";

/** Bir martalik nonce: cookie'ga yoziladi va Google'ga beriladi, token ichida qaytib keladi. */
export async function startGoogleSignIn(): Promise<string> {
  const nonce = randomBytes(24).toString("base64url");
  (await cookies()).set(GOOGLE_NONCE_COOKIE, nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60,
  });
  return nonce;
}

/** Google hisobiga mos foydalanuvchini topadi, email bo'yicha bog'laydi yoki yangisini yaratadi. */
async function userForGoogle(p: GoogleProfile): Promise<string | null> {
  const bySub = await db.query.users.findFirst({ where: eq(users.googleSub, p.sub) });
  if (bySub) return bySub.id;

  const byEmail = await db.query.users.findFirst({ where: eq(users.email, p.email) });
  if (byEmail) {
    // Email boshqa Google hisobiga bog'langan bo'lsa, ruxsat bermaymiz.
    if (byEmail.googleSub && byEmail.googleSub !== p.sub) return null;
    await db.update(users).set({ googleSub: p.sub }).where(eq(users.id, byEmail.id));
    return byEmail.id;
  }

  const [created] = await db
    .insert(users)
    .values({ name: p.name, email: p.email, passwordHash: "", googleSub: p.sub })
    .returning({ id: users.id });
  return created.id;
}

export async function googleSignIn(credential: string): Promise<ActionState> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return { error: "Google bilan kirish sozlanmagan" };
  if (typeof credential !== "string" || credential.length > 4096) {
    return { error: "Google javobi noto'g'ri" };
  }

  const store = await cookies();
  const nonce = store.get(GOOGLE_NONCE_COOKIE)?.value ?? "";
  store.delete(GOOGLE_NONCE_COOKIE);

  let profile: GoogleProfile;
  try {
    profile = await verifyGoogleIdToken(credential, { clientId, nonce });
  } catch {
    return { error: "Google orqali kirib bo'lmadi. Qaytadan urinib ko'ring." };
  }

  const userId = await userForGoogle(profile);
  if (!userId) return { error: "Bu email boshqa Google hisobiga bog'langan" };

  await createSession(userId);
  redirect("/olam");
}
