import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { creditPurchases } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, PageHeader } from "@/components/ui";
import { TARIF } from "@/config/tarif";
import { getQuota } from "@/lib/billing";
import { requireUser } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";

const som = (n: number) => `${new Intl.NumberFormat("uz-UZ").format(n)} so'm`;
import { activeProviders } from "@/lib/payments";
import { buyPack } from "./actions";

export const metadata = { title: "Tarif" };

const STATUS = { kutilmoqda: "Kutilmoqda", tolangan: "To'langan", bekor: "Bekor qilingan" } as const;

export default async function TarifPage({ searchParams }: PageProps<"/panel/tarif">) {
  const user = await requireUser();
  const { tolov } = await searchParams;
  const [quota, purchases] = await Promise.all([
    getQuota(user.id),
    db
      .select()
      .from(creditPurchases)
      .where(eq(creditPurchases.userId, user.id))
      .orderBy(desc(creditPurchases.createdAt))
      .limit(20),
  ]);
  const providers = activeProviders();
  const pct = Math.round((quota.freeUsed / TARIF.freeMonthly) * 100);

  return (
    <>
      <PageHeader
        title="Tarif"
        description={`Har oy ${TARIF.freeMonthly} ta AI xabari bepul. Demo rejim doim bepul.`}
      />
      {tolov === "ok" && (
        <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          To&apos;lov qabul qilindi, xabarlar hisobingizga qo&apos;shildi.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-medium">Bu oy</h2>
          <p className="mt-2 text-3xl font-semibold">
            {quota.left} <span className="text-base font-normal text-zinc-500">ta xabar qoldi</span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
          </div>
          <ul className="mt-3 grid gap-1 text-sm text-zinc-600 dark:text-zinc-400">
            <li>Bepul: {quota.freeUsed} / {TARIF.freeMonthly} ishlatildi (oy boshida yangilanadi)</li>
            <li>Sotib olingan: {quota.paidLeft} ta (muddati tugamaydi)</li>
          </ul>
        </Card>
        <Card>
          <h2 className="font-medium">Xabar paketi</h2>
          <p className="mt-2 text-3xl font-semibold">{som(TARIF.packPriceUzs)}</p>
          <p className="mt-1 text-sm text-zinc-500">
            {TARIF.packMessages} ta AI xabari, bepul limit tugagach ishlatiladi
          </p>
          <div className="mt-4">
            {providers.length === 0 ? (
              <p className="text-sm text-zinc-500">To&apos;lov tizimi (Payme, Click, Uzum) tez orada ulanadi.</p>
            ) : (
              <ActionForm action={buyPack} submitLabel="Sotib olish" className="grid gap-3">
                <div className="flex flex-wrap gap-3 text-sm">
                  {providers.map((p, i) => (
                    <label key={p.key} className="flex items-center gap-2">
                      <input type="radio" name="provider" value={p.key} defaultChecked={i === 0} />
                      {p.label}
                    </label>
                  ))}
                </div>
              </ActionForm>
            )}
          </div>
        </Card>
      </div>
      {purchases.length > 0 && (
        <Card className="mt-6">
          <h2 className="mb-3 font-medium">Xaridlar</h2>
          <ul className="grid gap-2 text-sm">
            {purchases.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {p.messages} ta xabar · {som(p.amountUzs)}
                </span>
                <span className="flex items-center gap-2 text-zinc-500">
                  {formatDateTime(p.createdAt)} <Badge>{STATUS[p.status]}</Badge>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
