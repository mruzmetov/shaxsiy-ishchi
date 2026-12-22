import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

const publicColumns = { id: users.id, name: users.name, email: users.email };

/** Clerk'da shu id'li foydalanuvchi hali bormi? (Aniq "yo'q" javobidan boshqa xato yuqoriga uzatiladi.) */
async function existsInClerk(clerkId: string) {
  try {
    await (await clerkClient()).users.getUser(clerkId);
    return true;
  } catch (e) {
    if ((e as { status?: number }).status === 404) return false;
    throw e;
  }
}

/**
 * Birinchi kirish: Clerk hisobini bazadagi foydalanuvchiga bog'laydi yoki yangisini yaratadi.
 * Bizdagi `users.id` o'zgarmaydi, chunki shifrlash kaliti undan hosil qilinadi (src/lib/crypto.ts).
 */
async function linkClerkUser(clerkId: string) {
  const cu = await currentUser();
  const primary = cu?.primaryEmailAddress;
  // Faqat tasdiqlangan email bo'yicha bog'laymiz, aks holda birovning hisobini egallash mumkin bo'lardi.
  if (!cu || primary?.verification?.status !== "verified") return null;
  const email = primary.emailAddress.trim().toLowerCase();
  const name = (cu.fullName?.trim() || email.split("@")[0]).slice(0, 80);

  // Bir vaqtdagi ikki so'rov ham bitta qator yaratadi
  const [created] = await db
    .insert(users)
    .values({ clerkId, email, name })
    .onConflictDoNothing()
    .returning(publicColumns);
  if (created) return created;

  const [existing] = await db
    .select({ ...publicColumns, clerkId: users.clerkId })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (!existing) return null;
  // Email boshqa, hali mavjud Clerk hisobiga bog'langan bo'lsa ruxsat bermaymiz. O'sha hisob o'chirilgan yoki
  // boshqa Clerk muhitida (development -> production) yaratilgan bo'lsa, qayta bog'laymiz.
  if (existing.clerkId && existing.clerkId !== clerkId && (await existsInClerk(existing.clerkId))) return null;
  await db.update(users).set({ clerkId }).where(eq(users.id, existing.id));
  return { id: existing.id, name: existing.name, email: existing.email };
}

/**
 * Data Access Layer: joriy foydalanuvchini aniqlashning yagona joyi.
 * Sessiyani Clerk tekshiradi. Har bir sahifa va server action foydalanuvchini shu orqali oladi va
 * bazaga so'rovlarni FAQAT shu foydalanuvchi id'si (Clerk id'si emas) bo'yicha filtrlaydi.
 */
export const getCurrentUser = cache(async () => {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;
  const [row] = await db.select(publicColumns).from(users).where(eq(users.clerkId, clerkId)).limit(1);
  return row ?? (await linkClerkUser(clerkId));
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (user) return user;
  // Clerk'da kirgan, lekin bizda hisobga bog'lab bo'lmagan: /kirish ga qaytarsak cheksiz aylanib qoladi.
  const { userId } = await auth();
  redirect(userId ? "/kirish-xato" : "/kirish");
}
