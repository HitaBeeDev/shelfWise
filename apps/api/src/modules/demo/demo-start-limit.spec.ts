import type { Request } from "express";

import type { AppConfig } from "../../config/config.module.js";
import type { RedisThrottlerStorage } from "../../rate-limit/redis-throttler.storage.js";
import { DEMO_STARTS_PER_HOUR, DemoStartLimit } from "./demo-start-limit.js";

describe("DemoStartLimit", () => {
  const limiter = (isBlocked: boolean, enabled = true) => {
    const increment = vi.fn().mockResolvedValue({ isBlocked });
    const limit = new DemoStartLimit(
      { increment } as unknown as RedisThrottlerStorage,
      { env: {} } as AppConfig,
      enabled,
    );
    return { limit, increment };
  };
  const req = { ip: "203.0.113.7", headers: {} } as Request;

  it("answers 429 once an address has used up its hour", async () => {
    await expect(limiter(false).limit.check(req)).resolves.toBeUndefined();
    await expect(limiter(true).limit.check(req)).rejects.toMatchObject({ status: 429 });
  });

  it("counts per hour without storing the address", async () => {
    const { limit, increment } = limiter(false);
    await limit.check(req);
    const [key, ttl, max] = increment.mock.calls[0] as [string, number, number];
    expect(key).not.toContain(req.ip);
    expect([ttl, max]).toEqual([3_600_000, DEMO_STARTS_PER_HOUR]);
  });
});
