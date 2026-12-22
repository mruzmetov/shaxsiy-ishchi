import "server-only";
import Stripe from "stripe";
import { cancelPurchase, getPurchase, markPurchasePaid } from "@/lib/billing";
import type { PaymentProvider } from "./index";

/**
 * Stripe Checkout (bir martalik to'lov). Kalitlar: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET.
 * DIQQAT: Stripe O'zbekistonda hisob ochmaydi (https://stripe.com/global), shuning uchun kalitlar
 * qo'llab-quvvatlanadigan davlatdagi hisobdan olinishi kerak. Kalitlarsiz bu usul ko'rinmaydi.
 */
let client: Stripe | undefined;
const stripe = () => (client ??= new Stripe(process.env.STRIPE_SECRET_KEY!));

/** Stripe'da so'm ikki xonali valyuta: 25 000 so'm = 2 500 000 */
const CURRENCY = "uzs";
const toMinor = (uzs: number) => uzs * 100;

export const stripeProvider: PaymentProvider = {
  key: "stripe",
  label: "Bank kartasi (Stripe)",
  enabled: () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),

  async createCheckout({ purchaseId, label, amountUzs, returnUrl, cancelUrl }) {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      client_reference_id: purchaseId,
      line_items: [
        {
          quantity: 1,
          price_data: { currency: CURRENCY, unit_amount: toMinor(amountUzs), product_data: { name: label } },
        },
      ],
      success_url: returnUrl,
      cancel_url: cancelUrl,
    });
    if (!session.url) throw new Error("Stripe to'lov sahifasini qaytarmadi");
    return { redirectUrl: session.url };
  },

  async handleWebhook(request) {
    let event: Stripe.Event;
    try {
      event = stripe().webhooks.constructEvent(
        await request.text(),
        request.headers.get("stripe-signature") ?? "",
        process.env.STRIPE_WEBHOOK_SECRET!,
      );
    } catch {
      return Response.json({ error: "Imzo noto'g'ri" }, { status: 400 });
    }

    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object;
        // Ba'zi usullarda "completed" pul tushishidan oldin keladi, unda async_payment_succeeded kutiladi
        if (s.payment_status !== "paid" || !s.client_reference_id) break;
        const purchase = await getPurchase(s.client_reference_id);
        if (!purchase || s.currency !== CURRENCY || s.amount_subtotal !== toMinor(purchase.amountUzs)) {
          console.error("Stripe to'lovi xaridga mos kelmadi", s.id);
          break;
        }
        await markPurchasePaid(purchase.id, s.id);
        break;
      }
      case "checkout.session.expired":
      case "checkout.session.async_payment_failed": {
        const id = event.data.object.client_reference_id;
        if (id) await cancelPurchase(id);
        break;
      }
    }
    return Response.json({ received: true });
  },
};
