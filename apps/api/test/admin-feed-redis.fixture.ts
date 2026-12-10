import { randomUUID } from "node:crypto";

import type { INestApplication, INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { AdminSocketEvent } from "@shelfwise/shared";
import { type Socket } from "socket.io-client";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { AppConfig, loadConfig } from "../src/config/config.module.js";
import type { Env } from "../src/config/env.js";
import { AccessTokens } from "../src/modules/auth/access-tokens.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { adminFeedSocket } from "./admin-feed-socket.fixture.js";

const WEB = "http://localhost:3000";

export function setup() {
  const key = `test-feed-${randomUUID().slice(0, 8)}`;
  const base = loadConfig().env;
  const env: Env = { ...base, SOCKET_IO_REDIS_KEY: key, WEB_ORIGIN: [WEB] };
  const opened: { close: () => Promise<void> }[] = [];
  const sockets: Socket[] = [];
  const adminId = randomUUID();
  let token: string;
  let prisma: PrismaService;

  async function apiInstance(overrides: Partial<Env> = {}): Promise<INestApplication> {
    const config = { ...env, ...overrides };
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AppConfig)
      .useValue(new AppConfig(config))
      .compile();
    const app = module.createNestApplication();
    configureApp(app, config);
    await app.listen(0);
    opened.push(app);
    return app;
  }

  /** The worker's situation: the same providers, no HTTP server, so no socket server. */
  async function workerContext(): Promise<INestApplicationContext> {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AppConfig)
      .useValue(new AppConfig(env))
      .compile();
    const ctx = await module.init();
    opened.push(ctx);
    return ctx;
  }

  const { adminSocket, collect } = adminFeedSocket(() => token, sockets);

  const stockLow = (): AdminSocketEvent => ({
    name: "stock.low",
    payload: {
      productId: randomUUID(),
      slug: "a-book",
      title: "A Book",
      stock: 1,
      threshold: 3,
      at: new Date().toISOString(),
    },
  });

  beforeAll(async () => {
    const first = await apiInstance();
    prisma = first.get(PrismaService);
    await prisma.user.create({
      data: { id: adminId, email: `feed-redis-${key}@example.com`, name: "Admin", role: "ADMIN" },
    });
    token = await first.get(AccessTokens).sign({ userId: adminId, role: "ADMIN" });
  }, 60_000);

  afterAll(async () => {
    for (const s of sockets) s.disconnect();
    await prisma?.user.deleteMany({ where: { id: adminId } });
    for (const app of opened.reverse()) await app.close();
  });

  return {
    opened,
    workerContext,
    adminSocket,
    collect,
    stockLow,
    apiInstance,
    key,
  };
}
