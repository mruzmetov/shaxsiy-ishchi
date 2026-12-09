import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, DeleteButton, Empty, Input, Label, PageHeader, Select } from "@/components/ui";
import { requireUser } from "@/lib/dal";
import { monthTotals } from "@/lib/finance";
import { formatDate, formatMoney, todayISO } from "@/lib/format";
import { createTransaction, deleteTransaction } from "./actions";

export const metadata = { title: "Moliya" };

export default async function FinancePage() {
  const user = await requireUser();
  const [rows, totals] = await Promise.all([
    db.select().from(transactions)
      .where(eq(transactions.userId, user.id))
      .orderBy(desc(transactions.occurredOn), desc(transactions.createdAt))
      .limit(100),
    monthTotals(user.id),
  ]);

  return (
    <>
      <PageHeader title="Moliya" description="Daromad va xarajatlar hisobi" />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {totals.length === 0 && (
          <Card className="sm:col-span-3"><p className="text-sm text-zinc-500">Bu oyda hali yozuv yo&apos;q</p></Card>
        )}
        {totals.map((t) => (
          <Card key={t.currency}>
            <p className="text-xs uppercase text-zinc-500">Shu oy · {t.currency}</p>
            <p className="mt-1 text-sm text-emerald-700">+ {formatMoney(t.income, t.currency)}</p>
            <p className="text-sm text-red-600">− {formatMoney(t.expense, t.currency)}</p>
            <p className="mt-1 font-semibold">= {formatMoney(t.income - t.expense, t.currency)}</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <ActionForm action={createTransaction} submitLabel="Qo'shish">
            <Label text="Turi">
              <Select name="kind" defaultValue="xarajat">
                <option value="daromad">Daromad</option>
                <option value="xarajat">Xarajat</option>
              </Select>
            </Label>
            <div className="grid grid-cols-[1fr_96px] gap-2">
              <Label text="Summa"><Input name="amount" type="number" step="0.01" min="0" required /></Label>
              <Label text="Valyuta">
                <Select name="currency" defaultValue="UZS">
                  {["UZS", "USD", "EUR", "RUB"].map((c) => <option key={c}>{c}</option>)}
                </Select>
              </Label>
            </div>
            <Label text="Toifa"><Input name="category" placeholder="masalan: oylik, oziq-ovqat, qurilish" /></Label>
            <Label text="Izoh"><Input name="note" /></Label>
            <Label text="Sana"><Input name="occurredOn" type="date" defaultValue={todayISO()} required /></Label>
          </ActionForm>
        </Card>
        <Card className="overflow-x-auto p-0">
          {rows.length === 0 ? (
            <Empty text="Hali yozuv yo'q" />
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                    <td className="px-4 py-2 text-zinc-500">{formatDate(t.occurredOn)}</td>
                    <td className="px-4 py-2">
                      {t.category && <Badge>{t.category}</Badge>} {t.note}
                    </td>
                    <td className={`px-4 py-2 text-right font-medium ${t.kind === "daromad" ? "text-emerald-700" : "text-red-600"}`}>
                      {t.kind === "daromad" ? "+" : "−"} {formatMoney(t.amount, t.currency)}
                    </td>
                    <td className="px-2 py-1 text-right">
                      <DeleteButton id={t.id} action={deleteTransaction} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </>
  );
}
