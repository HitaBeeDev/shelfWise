import { BadRequestException, ServiceUnavailableException } from "@nestjs/common";
import Stripe from "stripe";

import type { AppConfig } from "../../config/config.module.js";
import { StripeWebhookVerifier } from "./stripe-webhook.verifier.js";

const SECRET = "whsec_test_secret";
const verifier = (env: { STRIPE_WEBHOOK_SECRET?: string } = { STRIPE_WEBHOOK_SECRET: SECRET }) =>
  new StripeWebhookVerifier({ env } as unknown as AppConfig);

const payload = JSON.stringify({
  id: "evt_test_1",
  object: "event",
  type: "payment_intent.succeeded",
  data: { object: { id: "pi_1", metadata: { orderId: "o1" } } },
});
const sign = (body: string, opts: { secret?: string; timestamp?: number } = {}) =>
  Stripe.webhooks.generateTestHeaderString({
    payload: body,
    secret: opts.secret ?? SECRET,
    ...(opts.timestamp === undefined ? {} : { timestamp: opts.timestamp }),
  });

describe("StripeWebhookVerifier", () => {
  it("accepts an event signed with the secret, over the exact raw bytes", () => {
    const event = verifier().verify(Buffer.from(payload), sign(payload));
    expect(event).toMatchObject({ id: "evt_test_1", type: "payment_intent.succeeded" });
  });

  it("refuses an edited body, another secret, a missing header and a stale delivery", () => {
    const edited = payload.replace("o1", "o2");
    const v = verifier();
    const cases: [Buffer, string | undefined][] = [
      [Buffer.from(edited), sign(payload)], // body changed after signing
      [Buffer.from(payload), sign(payload, { secret: "whsec_other" })],
      [Buffer.from(payload), undefined],
      [Buffer.from(payload), "t=1,v1=deadbeef"],
      [Buffer.from(payload), sign(payload, { timestamp: Math.floor(Date.now() / 1000) - 600 })],
    ];
    for (const [body, header] of cases) {
      expect(() => v.verify(body, header)).toThrow(BadRequestException);
    }
  });

  it("needs the raw body: the same JSON re-serialised doesn't verify", () => {
    const reserialised = JSON.stringify(JSON.parse(payload), null, 2);
    expect(() => verifier().verify(Buffer.from(reserialised), sign(payload))).toThrow(
      BadRequestException,
    );
  });

  it("answers 503 without a signing secret, and fails loudly without a raw body", () => {
    expect(() => verifier({}).verify(Buffer.from(payload), sign(payload))).toThrow(
      ServiceUnavailableException,
    );
    expect(() => verifier().verify(undefined, sign(payload))).toThrow(/rawBody: true/);
  });
});
