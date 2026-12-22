import { and, desc, eq } from "drizzle-orm";
import { Badge, Card, DeleteButton, Empty, PageHeader } from "@/components/ui";
import { FILE_TYPES, formatBytes, MAX_USER_BYTES } from "@/config/fayllar";
import { db } from "@/db";
import { files } from "@/db/schema";
import { requireUser } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";
import { s3Enabled } from "@/lib/s3";
import { open } from "@/lib/vault";
import { deleteFile } from "./actions";
import { Uploader } from "./uploader";

export const metadata = { title: "Fayllar" };

export default async function FilesPage() {
  const user = await requireUser();
  const rows = await db
    .select()
    .from(files)
    .where(and(eq(files.userId, user.id), eq(files.ready, true)))
    .orderBy(desc(files.createdAt));
  const used = rows.reduce((n, f) => n + f.size, 0);

  return (
    <>
      <PageHeader
        title="Fayllar"
        description={`Rasm, hujjat va cheklaringiz. ${formatBytes(MAX_USER_BYTES)} dan ${used ? formatBytes(used) : "0 KB"} band.`}
      />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          {s3Enabled() ? <Uploader /> : <p className="text-sm text-zinc-500">Fayl ombori hali ulanmagan.</p>}
        </Card>
        <div className="grid content-start gap-3">
          {rows.length === 0 && <Empty text="Hali fayl yuklanmagan" />}
          {rows.map((f) => (
            <Card key={f.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <a
                  href={`/api/fayl/${f.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate font-medium hover:underline"
                >
                  {open(user.id, f.nameEnc)}
                </a>
                <p className="mt-1 text-xs text-zinc-500">
                  <Badge>{FILE_TYPES[f.mime]?.label ?? "Fayl"}</Badge> {formatBytes(f.size)} · {formatDateTime(f.createdAt)}
                </p>
              </div>
              <DeleteButton id={f.id} action={deleteFile} />
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
