import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { contentDisposition, FILE_TYPES } from "@/config/fayllar";
import { db } from "@/db";
import { files } from "@/db/schema";
import { getCurrentUser } from "@/lib/dal";
import { downloadUrl } from "@/lib/s3";
import { open } from "@/lib/vault";

/** Faylni ochish: egasini tekshiradi va 5 daqiqalik S3 havolasiga yo'naltiradi. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/fayl/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Kirish talab qilinadi", { status: 401 });
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Fayl topilmadi", { status: 404 });
  const [f] = await db
    .select()
    .from(files)
    .where(and(eq(files.id, id), eq(files.userId, user.id), eq(files.ready, true)));
  if (!f) return new Response("Fayl topilmadi", { status: 404 });

  const disposition = contentDisposition(open(user.id, f.nameEnc), Boolean(FILE_TYPES[f.mime]?.inline));
  return new Response(null, {
    status: 302,
    headers: { Location: await downloadUrl(f.objectKey, f.mime, disposition), "Cache-Control": "private, no-store" },
  });
}
