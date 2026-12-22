"use server";

import { and, eq, lt, sum } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { formatBytes, isAllowedType, MAX_FILE_BYTES, MAX_USER_BYTES } from "@/config/fayllar";
import { db } from "@/db";
import { files } from "@/db/schema";
import { requireUser } from "@/lib/dal";
import { readId } from "@/lib/owned";
import { deleteObject, objectSize, s3Enabled, uploadUrl } from "@/lib/s3";
import { seal } from "@/lib/vault";

const path = "/panel/fayllar";

const schema = z.object({
  name: z.string().trim().min(1, "Fayl nomi yo'q").max(200, "Fayl nomi juda uzun"),
  mime: z.string().refine(isAllowedType, "Bu turdagi fayl qo'llab-quvvatlanmaydi"),
  size: z.number().int().min(1, "Fayl bo'sh").max(MAX_FILE_BYTES, `Fayl ${formatBytes(MAX_FILE_BYTES)} dan katta`),
});

/** Yuklab bo'lmay qolgan (1 soatdan eski) fayllarni tozalaydi, ular limitni band qilib turmasin. */
async function dropStale(userId: string) {
  const stale = await db
    .select({ id: files.id, key: files.objectKey })
    .from(files)
    .where(and(eq(files.userId, userId), eq(files.ready, false), lt(files.createdAt, new Date(Date.now() - 3600_000))));
  for (const f of stale) {
    await deleteObject(f.key);
    await db.delete(files).where(and(eq(files.id, f.id), eq(files.userId, userId)));
  }
}

/** 1-qadam: faylni ro'yxatga oladi va brauzer to'g'ridan-to'g'ri S3'ga yuklashi uchun havola beradi. */
export async function startUpload(input: unknown): Promise<{ error: string } | { id: string; url: string }> {
  const user = await requireUser();
  if (!s3Enabled()) return { error: "Fayl ombori hali ulanmagan" };
  const res = schema.safeParse(input);
  if (!res.success) return { error: res.error.issues[0]?.message ?? "Fayl noto'g'ri" };
  const { name, mime, size } = res.data;

  try {
    await dropStale(user.id);
    const [{ total }] = await db.select({ total: sum(files.size) }).from(files).where(eq(files.userId, user.id));
    if (Number(total ?? 0) + size > MAX_USER_BYTES) {
      return { error: `Joy tugadi: jami ${formatBytes(MAX_USER_BYTES)} gacha saqlash mumkin` };
    }
    const objectKey = `u/${user.id}/${crypto.randomUUID()}`;
    const url = await uploadUrl(objectKey, mime, size);
    const [row] = await db
      .insert(files)
      .values({ userId: user.id, objectKey, nameEnc: seal(user.id, name), mime, size })
      .returning({ id: files.id });
    return { id: row.id, url };
  } catch (e) {
    console.error("Fayl yuklashni boshlash xatosi", e);
    return { error: "Yuklashni boshlab bo'lmadi. Birozdan keyin urinib ko'ring." };
  }
}

/** 2-qadam: fayl haqiqatan S3'da ekanini tekshiradi va ro'yxatda ko'rsatadi. */
export async function finishUpload(id: string): Promise<{ error?: string }> {
  const user = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Fayl topilmadi" };
  const mine = and(eq(files.id, id), eq(files.userId, user.id));
  const [f] = await db.select().from(files).where(mine);
  if (!f) return { error: "Fayl topilmadi" };
  try {
    if ((await objectSize(f.objectKey)) !== f.size) return { error: "Fayl to'liq yuklanmadi" };
  } catch (e) {
    console.error("S3 tekshiruvi xatosi", e);
    return { error: "Fayl omborga yetib bormadi" };
  }
  await db.update(files).set({ ready: true }).where(mine);
  revalidatePath(path);
  return {};
}

export async function deleteFile(fd: FormData) {
  const user = await requireUser();
  const id = readId(fd);
  if (!id) return;
  const mine = and(eq(files.id, id), eq(files.userId, user.id));
  const [f] = await db.select({ key: files.objectKey }).from(files).where(mine);
  if (!f) return;
  // Avval S3: u yerda xato bo'lsa yozuv qoladi va qayta urinish mumkin
  await deleteObject(f.key);
  await db.delete(files).where(mine);
  revalidatePath(path);
}
