import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { HealthCheckService, HealthIndicatorService } from "@nestjs/terminus";
import type { Health } from "@shelfwise/shared";
import { ZodResponse } from "nestjs-zod";

import { ResponseDto } from "../common/validation.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { RedisService } from "../redis/redis.service.js";

class LiveResponse extends ResponseDto("health.live") {}
class ReadyResponse extends ResponseDto("health.ready") {}

/**
 * Under Render's 5 s health check timeout, so a hung database answers 503 instead of
 * timing out.
 */
export const CHECK_TIMEOUT_MS = 2_000;

export type Dependency = "database" | "redis";

/**
 * Liveness checks nothing beyond the process, so a database outage doesn't make the
 * platform restart a healthy API. Readiness reports each dependency's state; the driver's
 * error goes to the log, never into the response.
 */
@Controller("health")
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly indicator: HealthIndicatorService,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  @ZodResponse({ type: LiveResponse })
  live(): Health {
    return { status: "ok" };
  }

  @Get("ready")
  @ZodResponse({ type: ReadyResponse })
  async ready(): Promise<Health> {
    const result = await this.health
      .check([
        () =>
          this.indicator
            .check("database")
            .attempt(async () => {
              await this.prisma.$queryRaw`SELECT 1`;
            })
            .withTimeout(CHECK_TIMEOUT_MS),
        () =>
          this.indicator
            .check("redis")
            .attempt(async () => {
              // Typed as "PONG", but a Redis still loading its data answers LOADING.
              const pong: string = await this.redis.ping();
              if (pong !== "PONG") throw new Error(`unexpected PING reply: ${pong}`);
            })
            .withTimeout(CHECK_TIMEOUT_MS),
      ])
      .catch((error: unknown) => {
        // Terminus throws 503 with its result when a check is down; anything else is a bug.
        if (!(error instanceof ServiceUnavailableException)) throw error;
        return error.getResponse() as { details?: Record<string, { status: string }> };
      });

    const checks = Object.fromEntries(
      (["database", "redis"] as const).map((name) => [
        name,
        result.details?.[name]?.status === "up" ? "up" : "down",
      ]),
    ) as Record<Dependency, "up" | "down">;

    if (Object.values(checks).every((state) => state === "up")) return { status: "ok", checks };
    throw new ServiceUnavailableException({
      message: "Not ready",
      details: { status: "error", checks } satisfies Health,
    });
  }
}
