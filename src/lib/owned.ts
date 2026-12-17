import { z } from "zod";

/** Server action'larga kelgan id'ni tekshirish (UUID bo'lmasa so'rov bazaga yetmaydi). */
export const idSchema = z.object({ id: z.uuid() });

export function readId(fd: FormData): string | null {
  const res = idSchema.safeParse({ id: fd.get("id") });
  return res.success ? res.data.id : null;
}
