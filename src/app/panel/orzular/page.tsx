import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { dreams } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { Badge, Button, Card, DeleteButton, Empty, Input, Label, PageHeader, Textarea } from "@/components/ui";
import { requireUser } from "@/lib/dal";
import { createDream, deleteDream, toggleDream } from "./actions";

export const metadata = { title: "Orzular" };

export default async function DreamsPage() {
  const user = await requireUser();
  const rows = await db
    .select()
    .from(dreams)
    .where(eq(dreams.userId, user.id))
    .orderBy(asc(dreams.achieved), desc(dreams.createdAt));

  return (
    <>
      <PageHeader title="Orzular" description="Uy qurish, sayohat, oila... katta orzularingiz ro'yxati" />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <ActionForm action={createDream} submitLabel="Qo'shish">
            <Label text="Orzu"><Input name="title" required /></Label>
            <Label text="Toifa"><Input name="category" placeholder="masalan: uy, sayohat" /></Label>
            <Label text="Tavsif"><Textarea name="description" /></Label>
          </ActionForm>
        </Card>
        <div className="grid content-start gap-3 sm:grid-cols-2">
          {rows.length === 0 && <Empty text="Hali orzu qo'shilmagan" />}
          {rows.map((d) => (
            <Card key={d.id} className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{d.achieved ? "🌟 " : ""}{d.title}</p>
                <DeleteButton id={d.id} action={deleteDream} />
              </div>
              {d.description && <p className="whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-400">{d.description}</p>}
              <div className="mt-auto flex items-center justify-between">
                {d.category ? <Badge>{d.category}</Badge> : <span />}
                <form action={toggleDream}>
                  <input type="hidden" name="id" value={d.id} />
                  <Button variant="ghost" type="submit">
                    {d.achieved ? "Amalga oshdi ✓" : "Amalga oshdi deb belgilash"}
                  </Button>
                </form>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
