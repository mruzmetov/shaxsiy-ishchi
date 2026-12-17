import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { goals } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { Badge, Button, Card, DeleteButton, Empty, Input, Label, PageHeader, Select, Textarea } from "@/components/ui";
import { requireUser } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { createGoal, deleteGoal, toggleGoal } from "./actions";

export const metadata = { title: "Maqsadlar" };

const horizons = { qisqa: "Qisqa muddatli", orta: "O'rta muddatli", uzoq: "Uzoq muddatli (kelajak)" } as const;

export default async function GoalsPage() {
  const user = await requireUser();
  const rows = await db
    .select()
    .from(goals)
    .where(eq(goals.userId, user.id))
    .orderBy(asc(goals.done), asc(goals.targetDate));

  return (
    <>
      <PageHeader title="Maqsadlar" description="Bugungi va kelajakdagi maqsadlaringiz" />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <ActionForm action={createGoal} submitLabel="Qo'shish">
            <Label text="Maqsad"><Input name="title" required /></Label>
            <Label text="Tavsif"><Textarea name="description" /></Label>
            <Label text="Muddat turi">
              <Select name="horizon" defaultValue="orta">
                {Object.entries(horizons).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </Label>
            <Label text="Maqsad sanasi"><Input name="targetDate" type="date" /></Label>
          </ActionForm>
        </Card>
        <div className="grid content-start gap-3">
          {rows.length === 0 && <Empty text="Hali maqsad qo'shilmagan" />}
          {rows.map((g) => (
            <Card key={g.id} className={`flex items-start gap-3 ${g.done ? "opacity-60" : ""}`}>
              <form action={toggleGoal}>
                <input type="hidden" name="id" value={g.id} />
                <Button variant="ghost" type="submit" aria-label="Holatni almashtirish">
                  {g.done ? "✓" : "○"}
                </Button>
              </form>
              <div className="flex-1">
                <p className={`font-medium ${g.done ? "line-through" : ""}`}>{g.title}</p>
                {g.description && <p className="whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-400">{g.description}</p>}
                <div className="mt-2 flex flex-wrap gap-1">
                  <Badge>{horizons[g.horizon]}</Badge>
                  {g.targetDate && <Badge>{formatDate(g.targetDate)}</Badge>}
                </div>
              </div>
              <DeleteButton id={g.id} action={deleteGoal} />
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
