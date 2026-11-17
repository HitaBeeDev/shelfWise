import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { hash } from "@node-rs/argon2";
import {
  type AdminServerToClientEvents,
  type AdminSocketEvent,
  adminSocketEvents,
  authResponseSchema,
} from "@shelfwise/shared";
import { io, type Socket } from "socket.io-client";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { AppConfig, loadConfig } from "../src/config/config.module.js";
import { AccessTokens } from "../src/modules/auth/access-tokens.js";
import { ADMIN_ONLY } from "../src/modules/events/admin.gateway.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { allowMalformedAdminEvents } from "./setup/admin-event-contract.js";

const WEB = "http://localhost:3000";

/**
 * ★ The `/admin` Socket.IO gateway (CHECKLIST 17) on the real HTTP server, with the web
 * app's own client settings (websocket transport, `auth` as a function), and real access
 * tokens (AccessTokens, as Phase 10's login will sign them) for real users in Postgres.
 */
describe("admin live feed (Socket.IO /admin)", () => {
  let app: INestApplication;
  let url: string;
  let prisma: PrismaService;
  let tokens: AccessTokens;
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
    tokens = app.get(AccessTokens);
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
    ADMIN_TOKEN = await tokens.sign({ userId: adminId, role: "ADMIN" });
  });

  afterEach(() => {
    for (const s of sockets.splice(0)) s.disconnect();
  });

  afterAll(async () => {
    await prisma?.user.deleteMany({ where: { id: { in: [adminId, customerId] } } });
    await app?.close();
  });

  /** Connects like apps/web/src/lib/use-order-feed.ts does. */
  function connect(token: string | null, origin = WEB): Socket<AdminServerToClientEvents> {
    const socket: Socket<AdminServerToClientEvents> = io(`${url}/admin`, {
      auth: (cb) => cb({ token }),
      transports: ["websocket"],
      reconnection: false,
      extraHeaders: { Origin: origin },
    });
    sockets.push(socket);
    return socket;
  }

  const connected = (socket: Socket) =>
    new Promise<void>((resolve, reject) => {
      socket.once("connect", () => resolve());
      socket.once("connect_error", reject);
    });

  const refused = (socket: Socket) =>
    new Promise<Error>((resolve, reject) => {
      socket.once("connect", () => reject(new Error("connected, expected a refusal")));
      socket.once("connect_error", resolve);
    });

  const order = {
    orderId: randomUUID(),
    number: "SW-2026-000123",
    totalCents: 2598,
    itemCount: 2,
    at: new Date().toISOString(),
  };

  it("★ lets an admin in with the token from a real sign-in, and again after a refresh", async () => {
    // What the website does: POST /auth/login, keep the access token in memory, hand it to
    // the socket's `auth` callback; later POST /auth/refresh with the cookie for a new one.
    const api = () => request(app.getHttpServer() as App);
    const login = await api()
      .post("/api/v1/auth/login")
      .set("Origin", WEB)
      .send({ email: `feed-admin-${tag}@example.com`, password: PASSWORD })
      .expect(200);
    const { accessToken, user } = authResponseSchema.parse(login.body);
    expect(user.role).toBe("ADMIN");

    const first = connect(accessToken);
    await connected(first);
    const received = new Promise<unknown>((resolve) => first.once("order.paid", resolve));
    await app.get(AdminEvents).publish({ name: "order.paid", payload: order });
    expect(await received).toEqual(order);
    first.disconnect();

    const cookie = String(login.headers["set-cookie"]).split(";")[0]!;
    const refreshed = await api()
      .post("/api/v1/auth/refresh")
      .set("Origin", WEB)
      .set("Cookie", cookie)
      .expect(200);
    const fresh = authResponseSchema.parse(refreshed.body).accessToken;
    await connected(connect(fresh));

    // A customer's real sign-in token is refused, however it is obtained.
    await prisma.user.update({
      where: { id: customerId },
      data: { passwordHash: await hash(PASSWORD) },
    });
    const customer = await api()
      .post("/api/v1/auth/login")
      .set("Origin", WEB)
      .send({ email: `feed-customer-${tag}@example.com`, password: PASSWORD })
      .expect(200);
    const customerToken = authResponseSchema.parse(customer.body).accessToken;
    expect((await refused(connect(customerToken))).message).toBe(ADMIN_ONLY);
  });

  it("★ refuses a connection without a token or with a wrong one", async () => {
    expect((await refused(connect(null))).message).toBe(ADMIN_ONLY);
    expect((await refused(connect("not-an-admin"))).message).toBe(ADMIN_ONLY);
  });

  it("★ refuses non-admins: a customer, a customer's token claiming ADMIN, an expired admin token", async () => {
    const customer = await tokens.sign({ userId: customerId, role: "CUSTOMER" });
    expect((await refused(connect(customer))).message).toBe(ADMIN_ONLY);
    // Signed by us with role ADMIN, but the database says CUSTOMER (a stale or leaked claim).
    const stale = await tokens.sign({ userId: customerId, role: "ADMIN" });
    expect((await refused(connect(stale))).message).toBe(ADMIN_ONLY);
    const expired = await tokens.sign({ userId: adminId, role: "ADMIN" }, -1);
    expect((await refused(connect(expired))).message).toBe(ADMIN_ONLY);
    // An admin whose account is gone.
    const deleted = await tokens.sign({ userId: randomUUID(), role: "ADMIN" });
    expect((await refused(connect(deleted))).message).toBe(ADMIN_ONLY);
  });

  it("★ a demoted admin's token stops working at the next (re)connect", async () => {
    const socket = connect(ADMIN_TOKEN);
    await connected(socket);
    socket.disconnect();
    await prisma.user.update({ where: { id: adminId }, data: { role: "CUSTOMER" } });
    try {
      expect((await refused(connect(ADMIN_TOKEN))).message).toBe(ADMIN_ONLY);
    } finally {
      await prisma.user.update({ where: { id: adminId }, data: { role: "ADMIN" } });
    }
  });

  it("★ disconnects an admin's socket when its token expires", async () => {
    const shortLived = await tokens.sign({ userId: adminId, role: "ADMIN" }, 2);
    const socket = connect(shortLived);
    await connected(socket);
    const reason = await new Promise<string>((resolve) => socket.once("disconnect", resolve));
    // What makes the web client reconnect with a fresh token (use-order-feed.ts).
    expect(reason).toBe("io server disconnect");
  });

  it("★ delivers a published event to every connected admin, matching its shared schema", async () => {
    const [a, b] = [connect(ADMIN_TOKEN), connect(ADMIN_TOKEN)];
    await Promise.all([connected(a), connected(b)]);

    const received = Promise.all(
      [a, b].map(
        (s) => new Promise<unknown>((resolve) => s.once("order.created", (p) => resolve(p))),
      ),
    );
    await app.get(AdminEvents).publish({ name: "order.created", payload: order });

    for (const payload of await received) {
      expect(adminSocketEvents["order.created"].parse(payload)).toEqual(order);
    }
  });

  it("sends every event name the client listens for", async () => {
    const socket = connect(ADMIN_TOKEN);
    await connected(socket);
    const events: AdminSocketEvent[] = [
      { name: "order.created", payload: order },
      { name: "order.paid", payload: order },
      {
        name: "order.status_changed",
        payload: { ...order, from: "PAID", to: "SHIPPED" },
      },
      {
        name: "stock.low",
        payload: {
          productId: randomUUID(),
          slug: "a-book",
          title: "A Book",
          stock: 1,
          threshold: 3,
          at: order.at,
        },
      },
    ].map((e) => ({ ...e, payload: { ...e.payload } })) as AdminSocketEvent[];

    const got: string[] = [];
    socket.onAny((name: string) => got.push(name));
    for (const event of events) await app.get(AdminEvents).publish(event);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(got).toEqual(events.map((e) => e.name));
  });

  it("★ sends only the schema's fields: anything extra (a customer's email) is stripped", async () => {
    const socket = connect(ADMIN_TOKEN);
    await connected(socket);
    const received = new Promise<unknown>((resolve) => socket.once("order.created", resolve));
    await app.get(AdminEvents).publish({
      name: "order.created",
      payload: { ...order, email: "customer@example.com", shippingAddress: { city: "Berlin" } },
    } as AdminSocketEvent);
    expect(await received).toEqual(order);
  });

  it("never sends a malformed event: publish throws and nothing reaches the socket", async () => {
    allowMalformedAdminEvents(); // on purpose here
    const socket = connect(ADMIN_TOKEN);
    await connected(socket);
    const got: string[] = [];
    socket.onAny((name: string) => got.push(name));

    await expect(
      app.get(AdminEvents).publish({
        name: "order.created",
        payload: { ...order, totalCents: -1 },
      }),
    ).rejects.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(got).toEqual([]);
  });

  it("refuses a page on another origin even with a valid token (CORS)", async () => {
    const res = await fetch(`${url}/socket.io/?EIO=4&transport=polling`, {
      headers: { Origin: "https://evil.example" },
    });
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
    const ok = await fetch(`${url}/socket.io/?EIO=4&transport=polling`, {
      headers: { Origin: WEB },
    });
    expect(ok.headers.get("access-control-allow-origin")).toBe(WEB);
  });
});
