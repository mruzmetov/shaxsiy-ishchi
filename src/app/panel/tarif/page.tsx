import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { creditPurchases } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, PageHeader } from "@/components/ui";
import { PLANS, PREMIUM_FEATURES, TARIF } from "@/config/tarif";
import { getPremiumUntil, getQuota } from "@/lib/billing";
import { requireUser } from "@/lib/dal";
import { formatDate, formatDateTime } from "@/lib/format";
import { activeProviders, type PaymentProvider } from "@/lib/payments";
import { buy } from "./actions";

export const metadata = { title: "Tarif" };

const STATUS = { kutilmoqda: "Kutilmoqda", tolangan: "To'langan", bekor: "Bekor qilingan" } as const;
const som = (n: number) => `${new Intl.NumberFormat("uz-UZ").format(n)} so'm`;

function Providers({ list }: { list: Pick<PaymentProvider, "key" | "label">[] }) {
  return (
    <div className="flex flex-wrap gap-3 text-sm">
      {list.map((p, i) => (
        <label key={p.key} className="flex items-center gap-2">
          <input type="radio" name="provider" value={p.key} defaultChecked={i === 0} />
          {p.label}
        </label>
      ))}
    </div>
  );
}

const NoPayments = () => (
  <p className="text-sm text-zinc-500">To&apos;lov tizimi tez orada ulanadi.</p>
);

export default async function TarifPage({ searchParams }: PageProps<"/panel/tarif">) {
  const user = await requireUser();
  const { tolov } = await searchParams;
  const [quota, premiumUntil, purchases] = await Promise.all([
    getQuota(user.id),
    getPremiumUntil(user.id),
    db
      .select()
      .from(creditPurchases)
      .where(eq(creditPurchases.userId, user.id))
      .orderBy(desc(creditPurchases.createdAt))
      .limit(20),
  ]);
  const providers = activeProviders().map(({ key, label }) => ({ key, label }));
  const pct = Math.min(100, Math.round((quota.freeUsed / quota.monthly) * 100));
  const yearSaving = PLANS.premium_oy.priceUzs * 12 - PLANS.premium_yil.priceUzs;

  return (
    <>
      <PageHeader
        title="Tarif"
        description={`Bepul tarifda har oy ${TARIF.freeMonthly} ta AI xabari. Demo rejim doim bepul.`}
      />
      {tolov === "ok" && (
        <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Rahmat! To&apos;lov tasdiqlangach (odatda bir necha soniya) hisobingiz yangilanadi. Kerak bo&apos;lsa sahifani yangilang.
        </p>
      )}

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-medium">Bu oy</h2>
          {premiumUntil ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Premium · {formatDate(premiumUntil)} gacha
            </span>
          ) : (
            <Badge>Bepul tarif</Badge>
          )}
        </div>
        <p className="mt-2 text-3xl font-semibold">
          {quota.left} <span className="text-base font-normal text-zinc-500">ta xabar qoldi</span>
        </p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800" aria-label="Oylik limitdan ishlatilgani">
          <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
        </div>
        <ul className="mt-3 grid gap-1 text-sm text-zinc-600 dark:text-zinc-400">
          <li>
            Oylik limit: {quota.freeUsed} / {quota.monthly} ishlatildi (oy boshida yangilanadi)
          </li>
          <li>Sotib olingan: {quota.paidLeft} ta (muddati tugamaydi)</li>
        </ul>
      </Card>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-medium">Xabar paketi</h2>
          <p className="mt-2 text-3xl font-semibold">{som(PLANS.paket.priceUzs)}</p>
          <p className="mt-1 text-sm text-zinc-500">
            {TARIF.packMessages} ta AI xabari, oylik limit tugagach ishlatiladi
          </p>
          <div className="mt-4">
            {providers.length === 0 ? (
              <NoPayments />
            ) : (
              <ActionForm action={buy} submitLabel="Paketni olish" className="grid gap-3">
                <input type="hidden" name="plan" value="paket" />
                <Providers list={providers} />
              </ActionForm>
            )}
          </div>
        </Card>

        <Card className="border-amber-300 dark:border-amber-800">
          <div className="flex items-center gap-2">
            <h2 className="font-medium">Premium</h2>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Tavsiya
            </span>
          </div>
          <p className="mt-2 text-3xl font-semibold">
            {som(PLANS.premium_oy.priceUzs)} <span className="text-base font-normal text-zinc-500">/ oy</span>
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            Yillik: {som(PLANS.premium_yil.priceUzs)} ({som(yearSaving)} tejaysiz, 2 oy bepul)
          </p>
          <ul className="mt-3 grid gap-1.5 text-sm">
            {PREMIUM_FEATURES.map((f) => (
              <li key={f.text} className="flex items-start gap-2">
                <span className={f.soon ? "text-zinc-400" : "text-emerald-600"} aria-hidden>
                  ✓
                </span>
                <span className={f.soon ? "text-zinc-500" : ""}>
                  {f.text} {f.soon && <Badge>tez orada</Badge>}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            {providers.length === 0 ? (
              <NoPayments />
            ) : (
              <ActionForm action={buy} submitLabel={premiumUntil ? "Muddatni uzaytirish" : "Premium olish"} className="grid gap-3">
                <div className="flex flex-wrap gap-3 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="radio" name="plan" value="premium_oy" defaultChecked /> 1 oy
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" name="plan" value="premium_yil" /> 12 oy
                  </label>
                </div>
                <Providers list={providers} />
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
                  {PLANS[p.kind].label} · {som(p.amountUzs)}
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
