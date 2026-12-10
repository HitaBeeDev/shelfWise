import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { type AppConfig, loadConfig } from "../src/config/config.module.js";
import {
  type AuthorizationRequest,
  PaymentGateway,
} from "../src/modules/payments/payment-gateway.js";
import { StripeWebhookVerifier } from "../src/modules/payments/stripe-webhook.verifier.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { PaymentsQueue } from "../src/queues/payments.queue.js";
import { signedInAs } from "./setup/sign-in.js";

export async function startOrderStatusApp(secret: string, getSignedInUser: () => string | null) {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PaymentGateway)
    .useValue({
      authorize: (req: AuthorizationRequest) =>
        Promise.resolve({ paymentIntentId: `pi_${req.orderId}`, clientSecret: "s" }),
    })
    .overrideProvider(StripeWebhookVerifier)
    .useValue(
      new StripeWebhookVerifier({
        env: { STRIPE_WEBHOOK_SECRET: secret },
      } as unknown as AppConfig),
    )
    .overrideProvider(PaymentsQueue)
    .useValue({ enqueueCapture: () => Promise.resolve() })
    .overrideProvider(EmailQueue)
    .useValue({ enqueue: () => Promise.resolve() })
    .overrideProvider(CacheInvalidationService)
    .useValue({ invalidate: () => Promise.resolve() })
    .compile();
  const app = module.createNestApplication<INestApplication<App>>({ rawBody: true });
  app.use(
    signedInAs(app, () => {
      const id = getSignedInUser();
      return id ? { id, role: "CUSTOMER" } : null;
    }),
  );
  configureApp(app, loadConfig().env);
  await app.init();
  return app;
}
