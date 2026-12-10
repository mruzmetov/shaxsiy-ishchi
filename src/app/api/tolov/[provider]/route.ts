import type { NextRequest } from "next/server";
import { findProvider } from "@/lib/payments";

/**
 * To'lov tizimlarining webhook'lari uchun joy (Payme, Click, Uzum).
 * Ulanganda: so'rov imzosini tekshirish → purchaseId ni topish →
 * markPurchasePaid(purchaseId, providerRef) → tizim kutgan formatda javob.
 * Hozircha hech qaysi tizim ulanmagan.
 */
export async function POST(_req: NextRequest, ctx: RouteContext<"/api/tolov/[provider]">) {
  const { provider } = await ctx.params;
  if (!findProvider(provider) || provider === "test") {
    return Response.json({ error: "To'lov tizimi ulanmagan" }, { status: 501 });
  }
  return Response.json({ error: "Hali amalga oshirilmagan" }, { status: 501 });
}
