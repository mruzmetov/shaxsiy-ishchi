import "server-only";
import { markPurchasePaid } from "@/lib/billing";

/**
 * To'lov tizimlari uchun umumiy interfeys. Payme, Click yoki Uzum ulanganda faqat
 * shu faylga yangi provider qo'shiladi; xarid oqimi va UI o'zgarmaydi.
 *
 * Oqim: createPurchase (kutilmoqda) → provider.createCheckout → foydalanuvchi to'lov
 * sahifasiga o'tadi → provider webhook'i /api/tolov/<key> ga keladi → imzo tekshiriladi →
 * markPurchasePaid(purchaseId) (idempotent) → xabarlar hisobga qo'shiladi.
 */
export type CheckoutInput = { purchaseId: string; amountUzs: number; returnUrl: string };

export type PaymentProvider = {
  key: string;
  label: string;
  enabled: () => boolean;
  createCheckout: (input: CheckoutInput) => Promise<{ redirectUrl: string }>;
};

const notConnected = (label: string) => async (): Promise<{ redirectUrl: string }> => {
  throw new Error(`${label} hali ulanmagan`);
};

export const providers: PaymentProvider[] = [
  // TODO: Payme Merchant API (checkout.paycom.uz), kalitlar: PAYME_MERCHANT_ID, PAYME_KEY
  { key: "payme", label: "Payme", enabled: () => false, createCheckout: notConnected("Payme") },
  // TODO: Click SHOP API (my.click.uz), kalitlar: CLICK_SERVICE_ID, CLICK_MERCHANT_ID, CLICK_SECRET_KEY
  { key: "click", label: "Click", enabled: () => false, createCheckout: notConnected("Click") },
  // TODO: Uzum Bank checkout, kalitlar: UZUM_TERMINAL_ID, UZUM_API_KEY
  { key: "uzum", label: "Uzum", enabled: () => false, createCheckout: notConnected("Uzum") },
  {
    // Faqat sinov uchun: to'lovsiz darhol tasdiqlaydi. Production'da yoqmang.
    key: "test",
    label: "Sinov to'lovi",
    enabled: () => process.env.PAYMENTS_TEST_MODE === "1" && process.env.NODE_ENV !== "production",
    createCheckout: async ({ purchaseId, returnUrl }) => {
      await markPurchasePaid(purchaseId, `test-${Date.now()}`);
      return { redirectUrl: returnUrl };
    },
  },
];

export const activeProviders = () => providers.filter((p) => p.enabled());
export const findProvider = (key: string) => activeProviders().find((p) => p.key === key);
