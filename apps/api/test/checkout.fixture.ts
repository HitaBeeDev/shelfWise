import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import {
  type AuthorizationRequest,
  PaymentGateway,
} from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { checkoutData } from "./checkout-data.fixture.js";
import { checkoutRequests } from "./checkout-requests.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const { books, email, userId, seed, clear } = checkoutData();
  let signedInUser: string | null = null;

  /** The fake Stripe: records every authorisation, fails when told to. */
  const gateway = {
    calls: [] as AuthorizationRequest[],
    fail: null as Error | null,
    authorize(req: AuthorizationRequest) {
      this.calls.push(req);
      if (this.fail) return Promise.reject(this.fail);
      return Promise.resolve({
        paymentIntentId: `pi_test_${req.orderId}`,
        clientSecret: `pi_test_${req.orderId}_secret_x`,
      });
    },
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue(gateway)
      .compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedInUser ? { id: signedInUser, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seed(prisma);
  }, 60_000);

  beforeEach(async () => {
    gateway.calls = [];
    gateway.fail = null;
    signedInUser = null;
    await prisma.product.update({ where: { id: books.a }, data: { priceCents: 1299, stock: 10 } });
    await prisma.product.update({ where: { id: books.c }, data: { stock: 1, isActive: true } });
  });

  afterAll(async () => {
    if (prisma) {
      await clear(prisma, carts);
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const { address, input, guestWith, checkout, carts } = checkoutRequests(api, email);
  const ordersFor = () => prisma.order.count({ where: { email } });

  return {
    guestWith,
    books,
    checkout,
    gateway,
    email,
    get prisma() {
      return prisma;
    },
    address,
    api,
    input,
    get signedInUser() {
      return signedInUser;
    },
    set signedInUser(value: typeof signedInUser) {
      signedInUser = value;
    },
    userId,
    ordersFor,
    get app() {
      return app;
    },
  };
}
