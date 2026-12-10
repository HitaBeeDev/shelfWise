import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { hash } from "@node-rs/argon2";
import { type Socket } from "socket.io-client";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { AppConfig, loadConfig } from "../src/config/config.module.js";
import { AccessTokens } from "../src/modules/auth/access-tokens.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { orderPaidEvent } from "./admin-gateway-event.fixture.js";
import { adminGatewaySocket } from "./admin-gateway-socket.fixture.js";

const WEB = "http://localhost:3000";

export function setup() {
  let app: INestApplication;
  let url: string;
  let prisma: PrismaService;
  let ADMIN_TOKEN: string;
  const sockets: Socket[] = [];
  const tag = randomUUID().slice(0, 8);
  const adminId = randomUUID();
  const customerId = randomUUID();
  const PASSWORD = "correct horse battery staple";

  beforeAll(async () => {
    // Its own feed channel: other test files publish events through Redis meanwhile.
    const env = {
      ...loadConfig().env,
      WEB_ORIGIN: [WEB],
      SOCKET_IO_REDIS_KEY: `test-gateway-${tag}`,
    };
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AppConfig)
      .useValue(new AppConfig(env))
      .compile();
    app = module.createNestApplication();
    configureApp(app, env);
    await app.listen(0);
    url = (await app.getUrl()).replace("[::1]", "localhost");
    prisma = app.get(PrismaService);
    await prisma.user.createMany({
      data: [
        {
          id: adminId,
          email: `feed-admin-${tag}@example.com`,
          name: "Admin",
          role: "ADMIN",
          passwordHash: await hash(PASSWORD),
        },
        { id: customerId, email: `feed-customer-${tag}@example.com`, name: "Customer" },
      ],
    });
    ADMIN_TOKEN = await app.get(AccessTokens).sign({ userId: adminId, role: "ADMIN" });
  });

  afterEach(() => {
    for (const s of sockets.splice(0)) s.disconnect();
  });

  afterAll(async () => {
    await prisma?.user.deleteMany({ where: { id: { in: [adminId, customerId] } } });
    await app?.close();
  });

  const { connect, connected, refused } = adminGatewaySocket(() => url, sockets);

  const order = orderPaidEvent();

  return {
    get app() {
      return app;
    },
    tag,
    PASSWORD,
    connect,
    connected,
    order,
    get prisma() {
      return prisma;
    },
    customerId,
    refused,
    get tokens() {
      return app.get(AccessTokens);
    },
    adminId,
    get ADMIN_TOKEN() {
      return ADMIN_TOKEN;
    },
    get url() {
      return url;
    },
  };
}
