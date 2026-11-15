/**
 * The mock API as a real HTTP server (dev only): `pnpm --filter @shelfwise/web dev:mock`.
 *
 * Why a server and not MSW's browser service worker: Server Components (book pages)
 * fetch on the Next.js server, which a service worker can't see. A real server also gets
 * real cookies (refresh token, guest cart), CORS and Socket.IO, so the frontend talks to
 * it exactly like it will talk to the NestJS API. The handlers are plain MSW handlers,
 * reused by tests through `msw/node`.
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { faker } from "@faker-js/faker";
import { getResponse } from "msw";
import { Server as SocketServer } from "socket.io";

import { NOT_IN_API_YET, parseRealAreas, servedByRealApi, stillMocked } from "./areas";
import { buildOrder, db, type MockSettings, nextId, orderNumber, resetDb } from "./db";
import { clearCookie, readCookies, REFRESH_COOKIE, setCookie } from "./define";
import { emitAdminEvent, later, onAdminEvent } from "./events";
import { handlers } from "./handlers";
import {
  confirmMockPayment,
  type MockPaymentOutcome,
  setStatus,
  takeStock,
} from "./handlers/orders";

const PORT = Number(process.env.MOCK_API_PORT ?? 4010);
const FEED_INTERVAL_MS = Number(process.env.MOCK_FEED_INTERVAL_MS ?? 10_000);
/** Areas the real API answers (CHECKLIST 18, src/mocks/areas.ts); a bad list stops here. */
const REAL_AREAS = parseRealAreas(process.env.MOCK_REAL_AREAS);
const REAL_API_URL = (process.env.REAL_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
const isLocalOrigin = (origin: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

/* ── Node ⇄ Fetch API ──────────────────────────────────────────────────── */

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

function corsHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  const origin = req.headers.origin;
  if (origin && isLocalOrigin(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    headers.set("Access-Control-Expose-Headers", "x-request-id, x-mock-source");
    headers.set("Vary", "Origin");
  }
  return headers;
}

async function send(res: ServerResponse, response: Response, cors: Headers) {
  res.statusCode = response.status;
  // Who answered, for DevTools while areas are being switched off (CHECKLIST 18).
  res.setHeader("x-mock-source", response.headers.get("x-mock-source") ?? "mock");
  for (const [key, value] of cors) res.setHeader(key, value);
  for (const [key, value] of response.headers) {
    if (key.toLowerCase() !== "set-cookie") res.setHeader(key, value);
  }
  const cookies = response.headers.getSetCookie();
  if (cookies.length > 0) res.setHeader("Set-Cookie", cookies);
  res.end(Buffer.from(await response.arrayBuffer()));
}

const json = (body: unknown, status = 200, headers = new Headers()) => {
  headers.set("Content-Type", "application/json");
  return new Response(JSON.stringify(body), { status, headers });
};

/* ── Real API for the switched-off areas ───────────────────────────────── */

/** Hop-by-hop or recomputed: never copied between the two connections. */
const DROPPED_HEADERS = ["host", "connection", "content-length", "transfer-encoding", "keep-alive"];

/**
 * Forwards a request to the real API and hands its answer back as if the mock had given
 * it: same status, body and cookies (they're set on this origin, like the mock's own).
 * The API's CORS headers are replaced by this server's; `fetch` already decompressed the
 * body, so its encoding header goes too.
 */
async function forward(request: Request, url: URL): Promise<Response> {
  const headers = new Headers(request.headers);
  for (const name of DROPPED_HEADERS) headers.delete(name);
  let upstream: Response;
  try {
    upstream = await fetch(`${REAL_API_URL}${url.pathname}${url.search}`, {
      method: request.method,
      headers,
      body: request.body ? await request.arrayBuffer() : undefined,
      redirect: "manual",
    });
  } catch {
    return json(
      {
        statusCode: 502,
        error: "Bad Gateway",
        message: `The real API isn't reachable at ${REAL_API_URL} (MOCK_REAL_AREAS is set): start it with pnpm --filter @shelfwise/api dev`,
        requestId: nextId("req"),
      },
      502,
    );
  }
  const out = new Headers(upstream.headers);
  for (const name of [...DROPPED_HEADERS, "content-encoding"]) out.delete(name);
  for (const name of [...out.keys()]) if (name.startsWith("access-control-")) out.delete(name);
  out.set("x-mock-source", "api");
  const empty = upstream.status === 204 || upstream.status === 304;
  return new Response(empty ? null : await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: out,
  });
}

/* ── Toolbar control routes ────────────────────────────────────────────── */

async function control(req: IncomingMessage, url: URL): Promise<Response | null> {
  const parse = async () => JSON.parse((await readBody(req)).toString() || "{}") as unknown;

  if (url.pathname === "/__mock/settings") {
    if (req.method === "PUT") {
      const patch = (await parse()) as Partial<MockSettings>;
      if (typeof patch.latencyMs === "number") db.settings.latencyMs = Math.max(0, patch.latencyMs);
      if (typeof patch.failAll === "boolean") db.settings.failAll = patch.failAll;
      if (typeof patch.empty === "boolean") db.settings.empty = patch.empty;
    }
    return json(db.settings);
  }

  // Sign in as a demo user (or sign out) by setting the refresh cookie directly.
  if (url.pathname === "/__mock/session" && req.method === "POST") {
    const { as } = (await parse()) as { as?: "signed-out" | "customer" | "admin" };
    const headers = new Headers();
    const old = readCookies(new Request(url, { headers: { cookie: req.headers.cookie ?? "" } }))[
      REFRESH_COOKIE
    ];
    if (old) db.sessions.delete(old);
    if (as === "customer" || as === "admin") {
      const user = db.users.find((u) => u.id === (as === "admin" ? "usr_admin" : "usr_reader"));
      if (!user) return json({ message: "Demo user missing" }, 500);
      const sessionId = nextId("ses");
      db.sessions.set(sessionId, user.id);
      setCookie(headers, REFRESH_COOKIE, sessionId, "/api/v1/auth");
    } else {
      clearCookie(headers, REFRESH_COOKIE, "/api/v1/auth");
    }
    return new Response(null, { status: 204, headers });
  }

  if (url.pathname === "/__mock/reset" && req.method === "POST") {
    resetDb();
    return json(db.settings);
  }

  // Fake Stripe confirmPayment: the payment step's "Pay" in the placeholder calls this.
  if (url.pathname === "/__mock/stripe/confirm" && req.method === "POST") {
    const { orderId, outcome } = (await parse()) as {
      orderId?: string;
      outcome?: MockPaymentOutcome;
    };
    const result = confirmMockPayment(
      orderId ?? "",
      outcome === "declined" ? "declined" : "succeeded",
    );
    return result.ok ? json({ status: "processing" }) : json({ message: result.message }, 402);
  }

  // Fake Cloudinary: accepts the upload, returns Cloudinary's response shape.
  if (url.pathname === "/__mock/cloudinary/upload" && req.method === "POST") {
    await readBody(req);
    const publicId = `shelfwise/dev/covers/${nextId("cover")}`;
    return json({
      public_id: publicId,
      secure_url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
      width: 864,
      height: 576,
      format: "jpg",
      bytes: 120_253,
    });
  }

  return null;
}

/* ── HTTP server ───────────────────────────────────────────────────────── */

const httpServer = createServer((req, res) => {
  void (async () => {
    const cors = corsHeaders(req);
    try {
      if (req.method === "OPTIONS")
        return await send(res, new Response(null, { status: 204 }), cors);

      const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
      const controlled = await control(req, url);
      if (controlled) return await send(res, controlled, cors);

      const hasBody = req.method !== "GET" && req.method !== "HEAD";
      const body = hasBody ? await readBody(req) : undefined;
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (typeof value === "string") headers.set(key, value);
      }
      const request = new Request(url, {
        method: req.method,
        headers,
        body: body && body.length > 0 ? new Uint8Array(body) : undefined,
      });

      if (servedByRealApi(req.method ?? "GET", url.pathname, REAL_AREAS)) {
        return await send(res, await forward(request, url), cors);
      }
      const response = await getResponse(handlers, request);
      await send(
        res,
        response ??
          json(
            {
              statusCode: 404,
              error: "Not Found",
              message: `No mock for ${req.method} ${url.pathname}`,
              requestId: nextId("req"),
            },
            404,
          ),
        cors,
      );
    } catch (err) {
      console.error("[mock] request failed", err);
      await send(
        res,
        json(
          {
            statusCode: 500,
            error: "Internal Server Error",
            message: "Mock server error",
            requestId: nextId("req"),
          },
          500,
        ),
        cors,
      );
    }
  })();
});

/* ── Socket.IO: the admin live feed ────────────────────────────────────── */

const io = new SocketServer(httpServer, {
  cors: { origin: (origin, cb) => cb(null, !origin || isLocalOrigin(origin)), credentials: true },
});
const admin = io.of("/admin");

// Same rule as the real gateway: a valid admin access token on every (re)connect.
admin.use((socket, next) => {
  const token = (socket.handshake.auth as { token?: unknown }).token;
  const entry = typeof token === "string" ? db.accessTokens.get(token) : undefined;
  const user =
    entry && entry.expiresAt > Date.now() ? db.users.find((u) => u.id === entry.userId) : undefined;
  if (user?.role !== "ADMIN") return next(new Error("Admins only"));
  next();
});

onAdminEvent((name, payload) => admin.emit(name, payload));

/** While an admin is watching: a fake order every few seconds, paid shortly after. */
function fakeOrder() {
  if (admin.sockets.size === 0 || db.settings.failAll) return;
  const customer = faker.helpers.arrayElement(db.users.filter((u) => u.role === "CUSTOMER"));
  const product = faker.helpers.arrayElement(db.products.filter((p) => p.isActive && p.stock > 0));
  db.counters.order++;
  const order = buildOrder({
    id: nextId("ord"),
    number: orderNumber(db.counters.order),
    userId: customer.id,
    email: customer.email,
    name: customer.name,
    items: [
      {
        id: nextId("oit"),
        productId: product.id,
        productSlug: product.slug,
        title: product.title,
        authorNames: product.authorNames,
        format: product.format,
        isbn: product.isbn,
        coverId: product.coverId,
        quantity: 1,
        unitPriceCents: product.priceCents,
        lineTotalCents: product.priceCents,
        vatRateBps: 700,
      },
    ],
    status: "PENDING",
    createdAt: new Date(),
    shippingMethod: "STANDARD",
  });
  db.orders.unshift(order);
  emitAdminEvent("order.created", {
    orderId: order.id,
    number: order.number,
    totalCents: order.totals.totalCents,
    itemCount: 1,
    at: order.createdAt,
  });
  later(3000, () => {
    takeStock(product.id, 1);
    setStatus(order, "AUTHORIZED");
    setStatus(order, "PAID");
    emitAdminEvent("order.paid", {
      orderId: order.id,
      number: order.number,
      totalCents: order.totals.totalCents,
      itemCount: 1,
      at: new Date().toISOString(),
    });
  });
}

if (FEED_INTERVAL_MS > 0) setInterval(fakeOrder, FEED_INTERVAL_MS).unref();

httpServer.listen(PORT, () => {
  console.log(`🧪 Shelfwise mock API on http://localhost:${PORT}/api/v1 (Socket.IO /admin)`);
  if (REAL_AREAS.size > 0) {
    console.log(
      `   Real API (${REAL_API_URL}) for: ${[...REAL_AREAS].join(", ")}; mocked: the rest`,
    );
    for (const name of stillMocked(REAL_AREAS)) {
      console.log(`   ⚠ still mocked, not in the API yet: ${name} (${NOT_IN_API_YET[name]})`);
    }
  }
  console.log(
    `   ${db.products.length} books, ${db.users.length} users, ${db.orders.length} orders`,
  );
});
