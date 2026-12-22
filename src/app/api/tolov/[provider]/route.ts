import type { NextRequest } from "next/server";
import { findProvider } from "@/lib/payments";

/** To'lov tizimlarining webhook'lari. Imzoni har bir provider o'zi tekshiradi. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/tolov/[provider]">) {
  const provider = findProvider((await ctx.params).provider);
  if (!provider?.handleWebhook) {
    return Response.json({ error: "To'lov tizimi ulanmagan" }, { status: 501 });
  }
  return provider.handleWebhook(request);
}
