import { API_PREFIX, healthSchema } from "@shelfwise/shared";
import request from "supertest";

import { database, redis, setup } from "./health.controller.fixture.js";

describe("health endpoints · liveness and docs", () => {
  const fixture = setup();
  const { get } = fixture;

  it("is live, in the contract's shape", async () => {
    const res = await get("/health").expect(200);
    expect(healthSchema.parse(res.body)).toEqual({ status: "ok" });
  });

  it("stays live while every dependency is down: nothing to restart", async () => {
    database.query.mockRejectedValue(new Error("ECONNREFUSED"));
    redis.ping.mockRejectedValue(new Error("ECONNREFUSED"));
    await get("/health").expect(200);
  });

  it("documents both endpoints in Swagger, under the prefix", async () => {
    const res = await request(fixture.app.getHttpServer()).get("/docs/json").expect(200);
    const paths = Object.keys((res.body as { paths: Record<string, unknown> }).paths);
    expect(paths).toEqual(
      expect.arrayContaining([`${API_PREFIX}/health`, `${API_PREFIX}/health/ready`]),
    );
  });
});
