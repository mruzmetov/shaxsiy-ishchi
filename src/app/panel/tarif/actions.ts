"use server";

import { redirect } from "next/navigation";
import { createPurchase } from "@/lib/billing";
import { requireUser } from "@/lib/dal";
import type { ActionState } from "@/lib/forms";
import { findProvider } from "@/lib/payments";

export async function buyPack(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const provider = findProvider(String(fd.get("provider") ?? ""));
  if (!provider) return { error: "Bu to'lov usuli hozircha mavjud emas" };

  const purchase = await createPurchase(user.id, provider.key);
  let url: string;
  try {
    ({ redirectUrl: url } = await provider.createCheckout({
      purchaseId: purchase.id,
      amountUzs: purchase.amountUzs,
      returnUrl: "/panel/tarif?tolov=ok",
    }));
  } catch (e) {
    console.error("To'lov xatosi", e);
    return { error: "To'lovni boshlab bo'lmadi. Birozdan keyin urinib ko'ring." };
  }
  redirect(url);
}
