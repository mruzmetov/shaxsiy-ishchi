import { and, asc, desc, eq, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import { meetings } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, DeleteButton, Empty, Input, Label, PageHeader, Textarea } from "@/components/ui";
import { requireUser } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";
import { createMeeting, deleteMeeting } from "./actions";

export const metadata = { title: "Uchrashuvlar" };

type Meeting = typeof meetings.$inferSelect;

export default async function MeetingsPage() {
  const user = await requireUser();
  const now = new Date();
  const [upcoming, past] = await Promise.all([
    db.select().from(meetings)
      .where(and(eq(meetings.userId, user.id), gte(meetings.startsAt, now)))
      .orderBy(asc(meetings.startsAt)),
    db.select().from(meetings)
      .where(and(eq(meetings.userId, user.id), lt(meetings.startsAt, now)))
      .orderBy(desc(meetings.startsAt))
      .limit(30),
  ]);

  return (
    <>
      <PageHeader title="Uchrashuvlar" description="Rejadagi va o'tgan uchrashuvlar" />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <ActionForm action={createMeeting} submitLabel="Qo'shish">
            <Label text="Mavzu"><Input name="title" required /></Label>
            <Label text="Kim bilan"><Input name="withWhom" /></Label>
            <Label text="Qayerda"><Input name="location" /></Label>
            <Label text="Vaqti"><Input name="startsAt" type="datetime-local" required /></Label>
            <Label text="Izoh"><Textarea name="notes" /></Label>
          </ActionForm>
        </Card>
        <div className="grid content-start gap-6">
          <List title="Kelgusi" rows={upcoming} empty="Rejadagi uchrashuv yo'q" />
          <List title="O'tgan" rows={past} empty="O'tgan uchrashuv yo'q" />
        </div>
      </div>
    </>
  );
}

function List({ title, rows, empty }: { title: string; rows: Meeting[]; empty: string }) {
  return (
    <section className="grid gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">{title}</h2>
      {rows.length === 0 && <Empty text={empty} />}
      {rows.map((m) => (
        <Card key={m.id}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-medium">{m.title}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                <Badge>{formatDateTime(m.startsAt)}</Badge>
                {m.withWhom && <Badge>{m.withWhom}</Badge>}
                {m.location && <Badge>{m.location}</Badge>}
              </div>
            </div>
            <DeleteButton id={m.id} action={deleteMeeting} />
          </div>
          {m.notes && <p className="mt-2 whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-400">{m.notes}</p>}
        </Card>
      ))}
    </section>
  );
}
