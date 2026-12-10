import type { OpenAPIObject } from "@nestjs/swagger";
import { API_PREFIX, contract } from "@shelfwise/shared";
import request from "supertest";

import { setup } from "./app.setup.fixture.js";

describe("configureApp · routing", () => {
  const { server } = setup();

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
});
