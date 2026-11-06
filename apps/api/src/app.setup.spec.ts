import { Controller, Get, HttpCode, INestApplication, Post } from "@nestjs/common";
import type { OpenAPIObject } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import { API_PREFIX, contract } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { configureApp } from "./app.setup.js";
import { REQUEST_ID_HEADER } from "./common/request-id.js";

const WEB = "https://shelfwise.example";
const STAGING = "https://staging.shelfwise.example";

/** A route as a domain module will declare it, without the prefix. */
@Controller("payments")
class PaymentsProbe {
  @Post("webhook")
  @HttpCode(200)
  webhook() {
    return { received: true };
  }
}

@Controller("books")
class BooksProbe {
  @Get()
  list() {
    return [];
  }
}

describe("configureApp", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [PaymentsProbe, BooksProbe],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app, { WEB_ORIGIN: [WEB, STAGING] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();

  describe("global prefix", () => {
    it("puts every controller route under /api/v1", async () => {
      await request(server()).get(`${API_PREFIX}/books`).expect(200);
      await request(server()).get("/books").expect(404);
    });

    it("serves the Stripe webhook at exactly the contract's path, prefix included", async () => {
      const webhook = contract["payments.webhook"];
      expect(`${API_PREFIX}${webhook.path}`).toBe("/api/v1/payments/webhook");
      await request(server()).post(`${API_PREFIX}${webhook.path}`).expect(200);
    });

    it("keeps Swagger at /docs and documents the prefixed paths", async () => {
      const res = await request(server()).get("/docs/json").expect(200);
      expect(Object.keys((res.body as OpenAPIObject).paths).sort()).toEqual([
        "/api/v1/books",
        "/api/v1/payments/webhook",
      ]);
    });
  });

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

  it("still adds Helmet's headers and the request id", async () => {
    const res = await request(server()).get(`${API_PREFIX}/books`).expect(200);
    expect(res.headers["content-security-policy"]).toContain("script-src 'self'");
    expect(res.headers[REQUEST_ID_HEADER]).toBeDefined();
  });
});
