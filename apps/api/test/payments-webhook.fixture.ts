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

export function setup() {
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

  return {
    post,
    payload,
    sign,
    handled,
    SECRET,
    get handle() {
      return handle;
    },
    get app() {
      return app;
    },
  };
}
