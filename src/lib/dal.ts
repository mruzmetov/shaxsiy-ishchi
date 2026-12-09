import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { readSessionUser } from "./session";

/**
 * Data Access Layer: joriy foydalanuvchini aniqlashning yagona joyi.
 * Har bir sahifa va server action shu orqali foydalanuvchini oladi va
 * bazaga so'rovlarni FAQAT shu foydalanuvchi id'si bo'yicha filtrlaydi.
 */
export const getCurrentUser = cache(readSessionUser);

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/kirish");
  return user;
}
