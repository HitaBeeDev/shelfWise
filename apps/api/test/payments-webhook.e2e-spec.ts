import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import Stripe from "stripe";
import request from "supertest";
import type { App } from "supertest/types.js";
import type { MockInstance } from "vitest";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { type AppConfig, loadConfig } from "../src/config/config.module.js";
import { PaymentEventsService } from "../src/modules/payments/payment-events.service.js";
import { StripeWebhookVerifier } from "../src/modules/payments/stripe-webhook.verifier.js";

/**
 * ★ `POST /payments/webhook` (CHECKLIST 14.2) over HTTP, the app created like main.ts
 * (`rawBody: true`), real signature checks against a test signing secret.
 */
describe("POST /payments/webhook", () => {
  let app: INestApplication<App>;
  const SECRET = "whsec_e2e_test_secret";
  const handled: string[] = [];
  let handle: MockInstance<PaymentEventsService["handle"]>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StripeWebhookVerifier)
      .useValue(
        new StripeWebhookVerifier({
          env: { STRIPE_WEBHOOK_SECRET: SECRET },
        } as unknown as AppConfig),
      )
      .compile();
    app = module.createNestApplication({ rawBody: true });
    configureApp(app, loadConfig().env);
    await app.init();
    handle = vi.spyOn(app.get(PaymentEventsService), "handle").mockImplementation((event) => {
      handled.push(event.id);
      return Promise.resolve("processed" as const);
    });
  }, 60_000);

  beforeEach(() => {
    handled.length = 0;
  });

  afterAll(async () => {
    await app?.close();
  });

  const payload = JSON.stringify({
    id: "evt_e2e_1",
    object: "event",
    type: "payment_intent.succeeded",
    data: { object: { id: "pi_e2e", metadata: { orderId: "o1" } } },
  });
  const sign = (body: string, secret = SECRET, timestamp?: number) =>
    Stripe.webhooks.generateTestHeaderString({
      payload: body,
      secret,
      ...(timestamp === undefined ? {} : { timestamp }),
    });
  const post = (body: string, signature?: string) => {
    const req = request(app.getHttpServer())
      .post("/api/v1/payments/webhook")
      .set("Content-Type", "application/json");
    return (signature ? req.set("Stripe-Signature", signature) : req).send(body);
  };

  it("accepts an event signed by Stripe and hands it on (204)", async () => {
    await post(payload, sign(payload)).expect(204);
    expect(handled).toEqual(["evt_e2e_1"]);
  });

  it("verifies the raw bytes: the same JSON with other whitespace is refused", async () => {
    const pretty = JSON.stringify(JSON.parse(payload), null, 2);
    await post(pretty, sign(payload)).expect(400);
    expect(handled).toEqual([]);
  });

  it("refuses a forged, missing or stale signature, and never handles the event", async () => {
    await post(payload, sign(payload, "whsec_attacker")).expect(400);
    await post(payload).expect(400);
    await post(payload, "t=1,v1=0000").expect(400);
    const tenMinutesAgo = Math.floor(Date.now() / 1000) - 600;
    await post(payload, sign(payload, SECRET, tenMinutesAgo)).expect(400);
    const forgedOrder = payload.replace("o1", "o2"); // signed body edited in transit
    await post(forgedOrder, sign(payload)).expect(400);
    expect(handled).toEqual([]);
  });

  it("answers 500 when processing fails, so Stripe retries; 204 for a duplicate", async () => {
    handle.mockRejectedValueOnce(new Error("database down"));
    await post(payload, sign(payload)).expect(500);
    handle.mockResolvedValueOnce("duplicate");
    await post(payload, sign(payload)).expect(204);
  });

  it("leaves every other JSON route as it was", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/v1/cart/items")
      .send({ productId: "not-there", quantity: 1 })
      .expect(404);
    expect((res.body as { message: string }).message).toBe("No book with that id.");
  });
});
