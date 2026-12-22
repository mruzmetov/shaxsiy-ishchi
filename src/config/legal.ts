import "server-only";
import { connection } from "next/server";

/** Hujjatlar oxirgi yangilangan sana. */
export const LEGAL_UPDATED = "2026-yil 22-dekabr";

/** Murojaat uchun email: CONTACT_EMAIL o'zgaruvchisidan (ixtiyoriy). */
export async function contactEmail() {
  await connection();
  return process.env.CONTACT_EMAIL?.trim() || null;
}
