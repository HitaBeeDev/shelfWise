import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  type AdminServerToClientEvents,
  type AdminSocketEvent,
  adminSocketEvents,
} from "@shelfwise/shared";
import { io, type Socket } from "socket.io-client";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { ADMIN_ONLY } from "../src/modules/events/admin.gateway.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import { AdminSocketAuth } from "../src/modules/events/admin-socket-auth.js";

const ADMIN_TOKEN = "test-admin-token";
const WEB = "http://localhost:3000";

/**
 * ★ The `/admin` Socket.IO gateway (CHECKLIST 17) on the real HTTP server, with the web
 * app's own client settings (websocket transport, `auth` as a function). Until Phase 10
 * the handshake refuses everyone (AdminSocketAuth); here it accepts one test token, the
 * way the JWT check will accept an admin's access token.
 */
describe("admin live feed (Socket.IO /admin)", () => {
  let app: INestApplication;
  let url: string;
  const sockets: Socket[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AdminSocketAuth)
      .useValue({
        authenticate: (token: unknown) =>
          Promise.resolve(token === ADMIN_TOKEN ? { userId: randomUUID() } : null),
      })
      .compile();
    app = module.createNestApplication();
    configureApp(app, { ...loadConfig().env, WEB_ORIGIN: [WEB] });
    await app.listen(0);
    url = (await app.getUrl()).replace("[::1]", "localhost");
  });

  afterEach(() => {
    for (const s of sockets.splice(0)) s.disconnect();
  });

  afterAll(async () => {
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

  it("★ refuses a connection without a token or with a wrong one", async () => {
    expect((await refused(connect(null))).message).toBe(ADMIN_ONLY);
    expect((await refused(connect("not-an-admin"))).message).toBe(ADMIN_ONLY);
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

  it("never sends a malformed event: publish throws and nothing reaches the socket", async () => {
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
