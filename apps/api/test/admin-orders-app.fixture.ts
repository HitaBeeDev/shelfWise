import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { loadConfig } from "../src/config/config.module.js";
import { PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { signedInAs } from "./setup/sign-in.js";

export async function startAdminOrdersApp(
  isStripeDown: () => boolean,
  stripe: string[],
  emails: [string, string][],
  isAdmin: () => boolean,
) {
  const record = (what: string) => (paymentIntentId: string) => {
    if (isStripeDown()) return Promise.reject(new Error("Stripe unreachable"));
    stripe.push(`${what} ${paymentIntentId}`);
    return Promise.resolve();
  };
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PaymentGateway)
    .useValue({ refund: record("refund"), cancelAuthorization: record("release") })
    .overrideProvider(EmailQueue)
    .useValue({
      enqueue: (name: string, orderId: string) => {
        emails.push([name, orderId]);
        return Promise.resolve();
      },
    })
    .overrideProvider(CacheInvalidationService)
    .useValue({ invalidate: () => Promise.resolve() })
    .compile();
  const app = module.createNestApplication<INestApplication<App>>();
  // A real admin access token while `admin` is true; none (a guest) when it isn't.
  app.use(signedInAs(app, () => (isAdmin() ? { id: randomUUID(), role: "ADMIN" } : null)));
  configureApp(app, loadConfig().env);
  await app.init();
  return app;
}
