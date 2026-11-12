import { readFileSync } from "node:fs";

import { API_PREFIX, contract } from "@shelfwise/shared";

import { StripeGateway } from "./modules/payments/stripe.gateway.js";

/**
 * The Stripe CLI command, the docs and (later) the dashboard must use the webhook's exact
 * path, prefix included. These fail if docs/STRIPE.md or `pnpm stripe:listen` drift from
 * the contract.
 */
const root = new URL("../../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

const webhookUrl = `localhost:4000${API_PREFIX}${contract["payments.webhook"].path}`;
const listen = (JSON.parse(read("package.json")) as { scripts: Record<string, string> }).scripts[
  "stripe:listen"
]!;
const docs = read("docs/STRIPE.md");

describe("Stripe webhook docs", () => {
  it("forward to the contract's webhook path, prefix included", () => {
    expect(webhookUrl).toBe("localhost:4000/api/v1/payments/webhook");
    expect(listen).toContain(`--forward-to ${webhookUrl}`);
    expect(docs).toContain(`--forward-to ${webhookUrl}`);
    expect(docs).toContain(`http://${webhookUrl}`);
    // Every local URL in the guide carries the prefix.
    const urls = [...docs.matchAll(/localhost:4000(\/\S*)/g)].map((m) => m[1]!);
    expect(urls.length).toBeGreaterThan(0);
    for (const path of urls) expect(path.startsWith(API_PREFIX)).toBe(true);
  });

  it("document the same events the script forwards", () => {
    const events = /--events (\S+)/.exec(listen)![1]!.split(",");
    expect(events).toHaveLength(5);
    expect(docs).toContain(`--events ${events.join(",")}`);
    for (const event of events) expect(docs).toContain(event.split(".").at(-1));
  });

  it("explain the manual-capture flow the code actually uses (docs/PAYMENTS.md)", () => {
    const payments = read("docs/PAYMENTS.md");
    const params = StripeGateway.paymentIntentParams({
      orderId: "o",
      amountCents: 100,
      email: "a@example.test",
    });
    expect(params.capture_method).toBe("manual");
    expect(payments).toContain("capture_method manual");
    expect(Object.keys(params.metadata ?? {})).toEqual(["orderId"]);
    expect(payments).toContain("metadata.orderId");
    // Every event the API listens to is part of the explained flow or its failure table.
    const events = /--events (\S+)/.exec(listen)![1]!.split(",");
    for (const event of ["amount_capturable_updated", "succeeded"]) {
      expect(events).toContain(`payment_intent.${event}`);
      expect(payments).toContain(`payment_intent.${event}`);
    }
    expect(docs).toContain("[PAYMENTS.md](PAYMENTS.md)");
  });
});
