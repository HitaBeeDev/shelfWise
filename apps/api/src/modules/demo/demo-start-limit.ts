import { createHash } from "node:crypto";

import { HttpException, HttpStatus, Inject, Injectable } from "@nestjs/common";
import type { Request } from "express";

import { AppConfig } from "../../config/config.module.js";
import { forwardedClient } from "../../rate-limit/internal-client.js";
import { RATE_LIMITS_ENABLED } from "../../rate-limit/rate-limit.module.js";
import { RedisThrottlerStorage } from "../../rate-limit/redis-throttler.storage.js";

const HOUR_MS = 3_600_000;
export const DEMO_STARTS_PER_HOUR = 20;

/** On top of the per-minute limits: each start writes about a hundred rows. */
@Injectable()
export class DemoStartLimit {
  constructor(
    private readonly storage: RedisThrottlerStorage,
    private readonly config: AppConfig,
    @Inject(RATE_LIMITS_ENABLED) private readonly enabled: boolean,
  ) {}

  async check(req: Request): Promise<void> {
    if (!this.enabled) return;
    const ip = forwardedClient(req, this.config.env.INTERNAL_API_SECRET) ?? req.ip ?? "unknown";
    const key = `demo:${createHash("sha256").update(ip).digest("hex")}`;
    const { isBlocked } = await this.storage.increment(key, HOUR_MS, DEMO_STARTS_PER_HOUR, HOUR_MS);
    if (isBlocked) {
      throw new HttpException(
        "Too many demo sessions from here. Please try again later.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
