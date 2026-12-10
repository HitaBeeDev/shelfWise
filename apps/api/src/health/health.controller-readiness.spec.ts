import { healthSchema } from "@shelfwise/shared";

import { database, hang, redis, setup } from "./health.controller.fixture.js";
import { CHECK_TIMEOUT_MS } from "./health.controller.js";

describe("health endpoints · readiness", () => {
  const { get, expectNotReady } = setup();

  it("is ready when Postgres and Redis both answer", async () => {
    const res = await get("/health/ready").expect(200);
    expect(healthSchema.parse(res.body)).toEqual({
      status: "ok",
      checks: { database: "up", redis: "up" },
    });
  });

  it("is not ready without the database, and says which dependency failed", async () => {
    database.query.mockRejectedValue(
      new Error('connect ECONNREFUSED db.internal:5432 (user "shelfwise")'),
    );
    const res = await get("/health/ready");
    expectNotReady(res, { database: "down", redis: "up" });
    // Why it failed stays in the log.
    expect(JSON.stringify(res.body)).not.toContain("db.internal");
  });

  it("is not ready without Redis, or when it answers something other than PONG", async () => {
    redis.ping.mockRejectedValue(new Error("Connection is closed."));
    expectNotReady(await get("/health/ready"), { database: "up", redis: "down" });

    redis.ping.mockResolvedValue("LOADING");
    expectNotReady(await get("/health/ready"), { database: "up", redis: "down" });
  });

  it(
    "answers 503 in time when a dependency hangs, instead of hanging too",
    async () => {
      database.query.mockImplementation(hang);
      const started = Date.now();
      expectNotReady(await get("/health/ready"), { database: "down", redis: "up" });
      expect(Date.now() - started).toBeLessThan(CHECK_TIMEOUT_MS + 1_000);
    },
    CHECK_TIMEOUT_MS + 3_000,
  );
});
