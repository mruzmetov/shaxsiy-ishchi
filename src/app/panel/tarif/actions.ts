"use server";

import { redirect } from "next/navigation";
import { siteUrl } from "@/config/site";
import { PLANS, type PlanKey } from "@/config/tarif";
import { createPurchase } from "@/lib/billing";
import { requireUser } from "@/lib/dal";
import type { ActionState } from "@/lib/forms";
import { findProvider } from "@/lib/payments";

const isPlan = (v: unknown): v is PlanKey => typeof v === "string" && Object.hasOwn(PLANS, v);

/** Xabar paketi yoki Premium xaridi. Narx har doim serverdagi PLANS dan olinadi. */
export async function buy(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const plan = fd.get("plan");
  if (!isPlan(plan)) return { error: "Tarif noto'g'ri" };
  const provider = findProvider(String(fd.get("provider") ?? ""));
  if (!provider) return { error: "Bu to'lov usuli hozircha mavjud emas" };

  const purchase = await createPurchase(user.id, plan, provider.key);
  let url: string;
  try {
    ({ redirectUrl: url } = await provider.createCheckout({
      purchaseId: purchase.id,
      label: PLANS[plan].label,
      amountUzs: purchase.amountUzs,
      returnUrl: `${siteUrl()}/panel/tarif?tolov=ok`,
      cancelUrl: `${siteUrl()}/panel/tarif`,
    }));
  } catch (e) {
    console.error("To'lov xatosi", e);
    return { error: "To'lovni boshlab bo'lmadi. Birozdan keyin urinib ko'ring." };
  }
  redirect(url);
}
