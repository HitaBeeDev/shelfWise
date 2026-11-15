import { randomUUID } from "node:crypto";

import type { INestApplication, INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { AdminServerToClientEvents, AdminSocketEvent } from "@shelfwise/shared";
import { io, type Socket } from "socket.io-client";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { AppConfig, loadConfig } from "../src/config/config.module.js";
import type { Env } from "../src/config/env.js";
import { AccessTokens } from "../src/modules/auth/access-tokens.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

const WEB = "http://localhost:3000";

/**
 * ★ The admin feed across processes (CHECKLIST 17): the API's Socket.IO Redis adapter and
 * the worker's `@socket.io/redis-emitter`, against the real Redis. This file's apps share
 * one channel key of their own (SOCKET_IO_REDIS_KEY): pub/sub ignores the database
 * number, and other test files publish events at the same time.
 */
describe("admin feed through Redis (adapter + emitter)", () => {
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

  async function adminSocket(app: INestApplication): Promise<Socket<AdminServerToClientEvents>> {
    const url = (await app.getUrl()).replace("[::1]", "localhost");
    const socket: Socket<AdminServerToClientEvents> = io(`${url}/admin`, {
      auth: (cb) => cb({ token }),
      transports: ["websocket"],
      reconnection: false,
      extraHeaders: { Origin: WEB },
    });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once("connect", () => resolve());
      socket.once("connect_error", reject);
    });
    return socket;
  }

  /** Every event name the socket receives within `ms`. */
  function collect(socket: Socket, ms = 600): Promise<{ name: string; payload: unknown }[]> {
    const got: { name: string; payload: unknown }[] = [];
    socket.onAny((name: string, payload: unknown) => got.push({ name, payload }));
    return new Promise((resolve) => setTimeout(() => resolve(got), ms));
  }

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

  it("★ the worker's events reach an admin connected to the API (redis-emitter → adapter)", async () => {
    const api = opened[0] as INestApplication;
    const worker = await workerContext();
    const socket = await adminSocket(api);
    const received = collect(socket);

    const event = stockLow();
    await worker.get(AdminEvents).publish(event);

    expect(await received).toEqual([{ name: event.name, payload: event.payload }]);
  });

  it("★ an event published on one API instance reaches admins on another, exactly once", async () => {
    const [a, b] = [opened[0] as INestApplication, await apiInstance()];
    const [onA, onB] = [await adminSocket(a), await adminSocket(b)];
    const [gotA, gotB] = [collect(onA), collect(onB)];

    const event = stockLow();
    await a.get(AdminEvents).publish(event);

    const expected = [{ name: event.name, payload: event.payload }];
    expect(await gotA).toEqual(expected); // its own admins: once, not again via Redis
    expect(await gotB).toEqual(expected);
  });

  it("another deployment's events (a different channel key) never arrive", async () => {
    const socket = await adminSocket(opened[0] as INestApplication);
    const received = collect(socket);
    const other = await apiInstance({ SOCKET_IO_REDIS_KEY: `${key}-other` });
    await other.get(AdminEvents).publish(stockLow());
    expect(await received).toEqual([]);
  });

  it("★ Redis down: the API still delivers to its own admins, and nothing crashes", async () => {
    const offline = await apiInstance({ REDIS_URL: "redis://localhost:6399" });
    const socket = await adminSocket(offline);
    const received = collect(socket);
    const event = stockLow();
    await offline.get(AdminEvents).publish(event);
    expect(await received).toEqual([{ name: event.name, payload: event.payload }]);
  });
});
