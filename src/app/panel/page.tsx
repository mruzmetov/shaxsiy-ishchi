import Link from "next/link";
import { and, asc, count, eq, gte, ne } from "drizzle-orm";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import { db } from "@/db";
import { dreams, goals, journalEntries, meetings, projects } from "@/db/schema";
import { Badge, Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/dal";
import { monthTotals } from "@/lib/finance";
import { formatDateTime, formatMoney } from "@/lib/format";

export const metadata = { title: "Bosh sahifa" };

export default async function Dashboard() {
  const user = await requireUser();
  const mine = (t: { userId: AnySQLiteColumn }) => eq(t.userId, user.id);

  const [[activeProjects], [openGoals], [entries], [dreamCount], nextMeetings, goalList, totals] =
    await Promise.all([
      db.select({ n: count() }).from(projects).where(and(mine(projects), ne(projects.status, "tugallangan"))),
      db.select({ n: count() }).from(goals).where(and(mine(goals), eq(goals.done, false))),
      db.select({ n: count() }).from(journalEntries).where(mine(journalEntries)),
      db.select({ n: count() }).from(dreams).where(mine(dreams)),
      db.select().from(meetings)
        .where(and(mine(meetings), gte(meetings.startsAt, new Date())))
        .orderBy(asc(meetings.startsAt)).limit(5),
      db.select().from(goals)
        .where(and(mine(goals), eq(goals.done, false)))
        .orderBy(asc(goals.targetDate)).limit(5),
      monthTotals(user.id),
    ]);

  const stats = [
    ["Faol loyihalar", activeProjects.n, "/panel/loyihalar"],
    ["Ochiq maqsadlar", openGoals.n, "/panel/maqsadlar"],
    ["Kundalik yozuvlari", entries.n, "/panel/kundalik"],
    ["Orzular", dreamCount.n, "/panel/orzular"],
  ] as const;

  return (
    <>
      <PageHeader title={`Salom, ${user.name}!`} description="Bugungi umumiy ko'rinish" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, n, href]) => (
          <Link key={href} href={href}>
            <Card className="transition hover:border-emerald-500">
              <p className="text-sm text-zinc-500">{label}</p>
              <p className="mt-1 text-3xl font-semibold">{n}</p>
            </Card>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="mb-3 font-medium">Kelgusi uchrashuvlar</h2>
          {nextMeetings.length === 0 && <p className="text-sm text-zinc-500">Rejada yo&apos;q</p>}
          <ul className="grid gap-2 text-sm">
            {nextMeetings.map((m) => (
              <li key={m.id}>
                <p>{m.title}</p>
                <p className="text-zinc-500">{formatDateTime(m.startsAt)}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Yaqin maqsadlar</h2>
          {goalList.length === 0 && <p className="text-sm text-zinc-500">Ochiq maqsad yo&apos;q</p>}
          <ul className="grid gap-2 text-sm">
            {goalList.map((g) => (
              <li key={g.id} className="flex items-center justify-between gap-2">
                <span>{g.title}</span>
                {g.targetDate && <Badge>{g.targetDate}</Badge>}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Shu oy moliyasi</h2>
          {totals.length === 0 && <p className="text-sm text-zinc-500">Yozuv yo&apos;q</p>}
          <ul className="grid gap-2 text-sm">
            {totals.map((t) => (
              <li key={t.currency}>
                <span className="text-emerald-700">+{formatMoney(t.income, t.currency)}</span>{" "}
                <span className="text-red-600">−{formatMoney(t.expense, t.currency)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
