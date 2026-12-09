import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { journalEntries } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, DeleteButton, Empty, Input, Label, PageHeader, Textarea } from "@/components/ui";
import { requireUser } from "@/lib/dal";
import { formatDate, todayISO } from "@/lib/format";
import { open } from "@/lib/vault";
import { createEntry, deleteEntry } from "./actions";

export const metadata = { title: "Kundalik" };

export default async function JournalPage() {
  const user = await requireUser();
  const rows = await db
    .select()
    .from(journalEntries)
    .where(eq(journalEntries.userId, user.id))
    .orderBy(desc(journalEntries.entryDate), desc(journalEntries.createdAt))
    .limit(100);

  return (
    <>
      <PageHeader
        title="Kundalik"
        description="Shaxsiy yozuvlar. Matn bazada shifrlangan holda saqlanadi."
      />
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card>
          <ActionForm action={createEntry} submitLabel="Yozib qo'yish">
            <Label text="Sana"><Input name="entryDate" type="date" defaultValue={todayISO()} required /></Label>
            <Label text="Kayfiyat"><Input name="mood" placeholder="masalan: yaxshi" /></Label>
            <Label text="Bugun nima bo'ldi?"><Textarea name="content" rows={8} required /></Label>
          </ActionForm>
        </Card>
        <div className="grid content-start gap-3">
          {rows.length === 0 && <Empty text="Hali yozuv yo'q" />}
          {rows.map((e) => (
            <Card key={e.id}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex gap-2">
                  <Badge>{formatDate(e.entryDate)}</Badge>
                  {e.mood && <Badge>{e.mood}</Badge>}
                </div>
                <DeleteButton id={e.id} action={deleteEntry} />
              </div>
              <p className="whitespace-pre-line text-sm">{open(user.id, e.contentEnc)}</p>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
