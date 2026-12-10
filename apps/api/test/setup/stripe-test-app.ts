import type { INestApplication } from "@nestjs/common";
import { Test, type TestingModuleBuilder } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../../src/app.module.js";
import { configureApp } from "../../src/app.setup.js";
import { type AppConfig, loadConfig } from "../../src/config/config.module.js";
import { StripeWebhookVerifier } from "../../src/modules/payments/stripe-webhook.verifier.js";

export function stripeTestModule(secret: string): TestingModuleBuilder {
  return Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(StripeWebhookVerifier)
    .useValue(new StripeWebhookVerifier({ env: { STRIPE_WEBHOOK_SECRET: secret } } as AppConfig));
}

export async function stripeTestApp(builder: TestingModuleBuilder) {
  const module = await builder.compile();
  const app = module.createNestApplication<INestApplication<App>>({ rawBody: true });
  configureApp(app, loadConfig().env);
  await app.init();
  return app;
}
