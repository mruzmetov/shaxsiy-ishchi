import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { Button, Card, DeleteButton, Empty, Input, Label, PageHeader, Select, Textarea } from "@/components/ui";
import { requireUser } from "@/lib/dal";
import { createProject, deleteProject, setProjectStatus } from "./actions";

export const metadata = { title: "Loyihalar" };

const statuses = { rejada: "Rejada", jarayonda: "Jarayonda", tugallangan: "Tugallangan" } as const;

export default async function ProjectsPage() {
  const user = await requireUser();
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.userId, user.id))
    .orderBy(desc(projects.createdAt));

  return (
    <>
      <PageHeader title="Loyihalar" description="Ishlaringiz va ularning holati" />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <ActionForm action={createProject} submitLabel="Qo'shish">
            <Label text="Nomi"><Input name="title" required /></Label>
            <Label text="Tavsif"><Textarea name="description" /></Label>
            <Label text="Holati">
              <Select name="status" defaultValue="rejada">
                {Object.entries(statuses).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </Label>
          </ActionForm>
        </Card>
        <div className="grid content-start gap-3">
          {rows.length === 0 && <Empty text="Hali loyiha qo'shilmagan" />}
          {rows.map((p) => (
            <Card key={p.id} className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{p.title}</p>
                <DeleteButton id={p.id} action={deleteProject} />
              </div>
              {p.description && <p className="whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-400">{p.description}</p>}
              <div className="flex flex-wrap gap-1">
                {Object.entries(statuses).map(([v, l]) => (
                  <form key={v} action={setProjectStatus}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="status" value={v} />
                    <Button
                      variant="ghost"
                      type="submit"
                      className={p.status === v ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : ""}
                    >
                      {l}
                    </Button>
                  </form>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
