"use server";

import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { ActionState } from "@/lib/forms";
import { verifyGoogleIdToken, type GoogleProfile } from "@/lib/google";
import { createSession, destroySession } from "@/lib/session";

export async function logout() {
  await destroySession();
  redirect("/kirish");
}

// Kirish faqat Google orqali (One Tap / tugma). Parol bilan kirish yo'q.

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
    .values({ name: p.name, email: p.email, googleSub: p.sub })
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
