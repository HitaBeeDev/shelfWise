import { API_PREFIX } from "@shelfwise/shared";
import request from "supertest";

import { setup, STAGING, WEB } from "./app.setup.fixture.js";
import { REQUEST_ID_HEADER } from "./common/request-id.js";

describe("configureApp · cross origin requests", () => {
  const { server } = setup();

  describe("CORS", () => {
    it("lets the website read responses, cookies included", async () => {
      const res = await request(server()).get(`${API_PREFIX}/books`).set("Origin", WEB).expect(200);
      expect(res.headers["access-control-allow-origin"]).toBe(WEB);
      expect(res.headers["access-control-allow-credentials"]).toBe("true");
      expect(res.headers["access-control-expose-headers"]).toBe(REQUEST_ID_HEADER);
      // The answer depends on Origin, so caches must keep one copy per origin.
      expect(res.headers.vary).toMatch(/Origin/);
    });

    it("allows every configured origin, each named exactly", async () => {
      const res = await request(server()).get(`${API_PREFIX}/books`).set("Origin", STAGING);
      expect(res.headers["access-control-allow-origin"]).toBe(STAGING);
    });

    it("answers the website's preflight for a signed-in JSON request", async () => {
      const res = await request(server())
        .options(`${API_PREFIX}/payments/webhook`)
        .set("Origin", WEB)
        .set("Access-Control-Request-Method", "PATCH")
        .set("Access-Control-Request-Headers", "content-type,authorization")
        .expect(204);
      expect(res.headers["access-control-allow-origin"]).toBe(WEB);
      expect(res.headers["access-control-allow-methods"]).toBe("GET,POST,PATCH,DELETE");
      expect(res.headers["access-control-allow-headers"]).toBe(
        "Content-Type,Authorization,x-request-id",
      );
      expect(res.headers["access-control-max-age"]).toBe("7200");
    });

    it.each([
      ["another site", "https://evil.example"],
      ["a lookalike of the real origin", "https://shelfwise.example.evil.example"],
      ["the real host over plain http", "http://shelfwise.example"],
      ["the null origin (sandboxed iframes, file://)", "null"],
    ])("gives %s no CORS headers", async (_, origin) => {
      const res = await request(server()).get(`${API_PREFIX}/books`).set("Origin", origin);
      // No Allow-Origin, so the browser won't hand the response to that page. (The cors
      // package sends Allow-Credentials regardless; on its own it grants nothing.)
      expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    });

    it("leaves requests without an Origin alone (server-side Next.js, Stripe, curl)", async () => {
      const res = await request(server()).post(`${API_PREFIX}/payments/webhook`).expect(200);
      expect(res.body).toEqual({ received: true });
    });
  });
});
