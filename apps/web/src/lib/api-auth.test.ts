import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const okSchema = z.object({ ok: z.literal(true), url: z.string() });

/**
 * ★ The client side of real auth (CHECKLIST 18): `api()` sends the access token, and on a
 * 401 refreshes once (single-flight, `auth/refresh.ts`) and retries with the new token.
 * Driven against an in-process HTTP server that answers like the API: 401 for the old
 * token, a new token from `POST /auth/refresh` (whose cookie the browser would send).
 */

const USER = {
  id: "u1",
  email: "reader@shelfwise.test",
  name: "Rosa",
  role: "CUSTOMER",
  emailVerified: true,
};

let server: Server;
let refreshes = 0;
let refreshWorks = true;
const seen: string[] = [];

function handle(req: IncomingMessage, res: ServerResponse) {
  const json = (status: number, body: unknown) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };
  const auth = req.headers.authorization ?? "none";
  seen.push(`${req.method} ${req.url} ${auth}`);
  if (req.url === "/api/v1/auth/refresh") {
    refreshes++;
    // A moment's delay, so parallel callers really overlap.
    setTimeout(() => {
      if (refreshWorks) json(200, { accessToken: "new-token", user: USER });
      else json(401, { statusCode: 401, error: "Unauthorized", message: "Your session ended." });
    }, 50);
    return;
  }
  if (auth !== "Bearer new-token") {
    return json(401, { statusCode: 401, error: "Unauthorized", message: "Your session expired." });
  }
  json(200, { ok: true, url: req.url });
}

let api: typeof import("./api").api;
let session: typeof import("./auth/session-store");

beforeAll(async () => {
  server = createServer(handle);
  await new Promise<void>((resolve) => server.listen(0, () => resolve()));
  // The client reads its API origin when it loads.
  vi.stubEnv("NEXT_PUBLIC_API_URL", `http://localhost:${(server.address() as AddressInfo).port}`);
  ({ api } = await import("./api"));
  session = await import("./auth/session-store");
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
});

beforeEach(() => {
  refreshes = 0;
  refreshWorks = true;
  seen.length = 0;
  session.setSession({ accessToken: "old-token", user: USER as never });
});

describe("api() with an expired access token", () => {
  it("★ refreshes once and retries, even for parallel requests", async () => {
    const results = await Promise.all(["/a", "/b", "/c"].map((p) => api(p, { schema: okSchema })));
    expect(results).toEqual(["/a", "/b", "/c"].map((p) => ({ ok: true, url: `/api/v1${p}` })));
    expect(refreshes).toBe(1); // one rotation: parallel refreshes would look like theft
    expect(session.getAccessToken()).toBe("new-token");
    expect(seen.filter((s) => s.endsWith("Bearer new-token"))).toHaveLength(3);
  });

  it("★ signs out when the refresh fails (the session ended), and reports the 401", async () => {
    refreshWorks = false;
    await expect(api("/a")).rejects.toMatchObject({ statusCode: 401 });
    expect(refreshes).toBe(1);
    expect(session.getSession().status).toBe("unauthenticated");
  });

  it("doesn't refresh for requests that opt out of auth", async () => {
    await expect(api("/a", { auth: false })).rejects.toMatchObject({ statusCode: 401 });
    expect(refreshes).toBe(0);
    expect(seen).toEqual(["GET /api/v1/a none"]);
  });
});
