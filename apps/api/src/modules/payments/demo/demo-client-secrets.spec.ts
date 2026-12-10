import { DemoClientSecrets } from "./demo-client-secrets.js";
import { demoPaymentIntentId, isDemoPaymentIntentId } from "./demo-events.js";

const orderId = "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";
const facts = {
  paymentIntentId: demoPaymentIntentId(orderId),
  orderId,
  amountCents: 1993,
  method: "paypal",
};

describe("demo PaymentIntents", () => {
  it("are one per order, like Stripe's idempotency key", () => {
    expect(demoPaymentIntentId(orderId)).toBe(demoPaymentIntentId(orderId));
    expect(demoPaymentIntentId(orderId)).not.toBe(demoPaymentIntentId(`${orderId.slice(0, -1)}c`));
    expect(isDemoPaymentIntentId(demoPaymentIntentId(orderId))).toBe(true);
  });

  it("★ hand out client secrets only the API can make", () => {
    const secrets = new DemoClientSecrets("a".repeat(32));
    const secret = secrets.for(facts.paymentIntentId);
    expect(secret).toMatch(/^pi_demo_[0-9a-f]{24}_secret_[0-9a-f]{32}$/);
    expect(secrets.verify(secret)).toBe(facts.paymentIntentId);
    // Another server's key, a changed signature, another intent: all refused.
    expect(new DemoClientSecrets("b".repeat(32)).verify(secret)).toBeNull();
    expect(secrets.verify(`${secret.slice(0, -1)}${secret.endsWith("0") ? "1" : "0"}`)).toBeNull();
    const other = demoPaymentIntentId("0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c");
    expect(secrets.verify(secret.replace(facts.paymentIntentId, other))).toBeNull();
    expect(secrets.verify("pi_123_secret_abc")).toBeNull();
  });
});
