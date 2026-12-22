import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

const billing = vi.hoisted(() => ({
  getPurchase: vi.fn(),
  markPurchasePaid: vi.fn(),
  cancelPurchase: vi.fn(),
}));
vi.mock("@/lib/billing", () => billing);

const SECRET = "whsec_test";
process.env.STRIPE_SECRET_KEY = "sk_test_x";
process.env.STRIPE_WEBHOOK_SECRET = SECRET;
const { stripeProvider } = await import("@/lib/payments/stripe");

const session = { id: "cs_1", client_reference_id: "p1", payment_status: "paid", currency: "uzs", amount_subtotal: 2_500_000 };

function send(object: object, { type = "checkout.session.completed", secret = SECRET } = {}) {
  const payload = JSON.stringify({ id: "evt_1", object: "event", type, data: { object } });
  const signature = new Stripe("sk_test_x").webhooks.generateTestHeaderString({ payload, secret });
  return stripeProvider.handleWebhook!(
    new Request("http://x/api/tolov/stripe", { method: "POST", body: payload, headers: { "stripe-signature": signature } }),
  );
}

describe("Stripe webhook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    billing.getPurchase.mockResolvedValue({ id: "p1", amountUzs: 25_000 });
  });

  it("to'langan xaridni tasdiqlaydi", async () => {
    expect((await send(session)).status).toBe(200);
    expect(billing.markPurchasePaid).toHaveBeenCalledWith("p1", "cs_1");
  });

  it("soxta imzoni rad etadi", async () => {
    expect((await send(session, { secret: "whsec_boshqa" })).status).toBe(400);
    expect(billing.markPurchasePaid).not.toHaveBeenCalled();
  });

  it("pul tushmagan yoki summasi mos kelmagan to'lovni tasdiqlamaydi", async () => {
    await send({ ...session, payment_status: "unpaid" });
    await send({ ...session, amount_subtotal: 100 });
    await send({ ...session, currency: "usd" });
    expect(billing.markPurchasePaid).not.toHaveBeenCalled();
  });

  it("muddati o'tgan to'lov oynasini bekor qiladi", async () => {
    await send(session, { type: "checkout.session.expired" });
    expect(billing.cancelPurchase).toHaveBeenCalledWith("p1");
  });
});
