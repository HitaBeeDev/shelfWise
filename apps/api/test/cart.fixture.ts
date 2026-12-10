import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { cartSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { cartData } from "./cart-data.fixture.js";
import { signedInAs } from "./setup/sign-in.js";

export function setupCart(clearOrders?: (prisma: PrismaService) => Promise<void>) {
  const { products, tag, userId, seed, clear } = cartData();
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const secret = loadConfig().env.COOKIE_SECRET;
  /** The test middleware signs the next request in as this user. */
  let signedInUser: string | null = null;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    // A real access token for the signed-in user; the API's guard sets req.user from it.
    app.use(signedInAs(app, () => (signedInUser ? { id: signedInUser, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await seed(prisma);
  }, 60_000);

  afterEach(() => {
    signedInUser = null;
  });

  afterAll(async () => {
    if (prisma) {
      await clearOrders?.(prisma);
      await clear(prisma, createdCarts);
    }
    await app?.close();
  });

  const createdCarts: string[] = [];
  const getCart = async (cookie?: string) => {
    const req = request(app.getHttpServer()).get("/api/v1/cart");
    const res = await (cookie ? req.set("Cookie", cookie) : req).expect(200);
    const cart = cartSchema.parse(res.body);
    createdCarts.push(cart.id);
    const setCookie = ([] as string[]).concat(res.headers["set-cookie"] ?? []);
    const cartCookie = setCookie.find((c) => c.startsWith("sw_cart="));
    return { cart, cartCookie, pair: cartCookie?.split(";")[0] };
  };

  return {
    products,
    tag,
    secret,
    userId,
    getCart,
    createdCarts,
    get app() {
      return app;
    },
    get prisma() {
      return prisma;
    },
    set signedInUser(user: string | null) {
      signedInUser = user;
    },
  };
}

export type CartFixture = ReturnType<typeof setupCart>;
