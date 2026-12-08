import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

import { type ExecutionContext, Module, type OnModuleInit } from "@nestjs/common";
import { APP_GUARD, HttpAdapterHost } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import type { Request } from "express";

import { AppConfig } from "../config/config.module.js";
import { RATE_LIMIT_TIERS, type RateLimitTier, tierFor } from "./rate-limits.js";
import { RedisThrottlerStorage } from "./redis-throttler.storage.js";

export const INTERNAL_SECRET_HEADER = "x-internal-secret";
/**
 * Lets the web server name the visitor behind an uncached search, so that visitor is
 * limited as if they had called the API directly. Trusted only with the secret.
 */
export const CLIENT_IP_HEADER = "x-client-ip";

const tierOf = (context: ExecutionContext): RateLimitTier | null => {
  const req = context.switchToHttp().getRequest<Request>();
  const route = req.route as { path?: string } | undefined;
  return route?.path ? tierFor(req.method, route.path) : "default";
};

function isInternal(req: Request, secret: string | undefined): boolean {
  const sent = req.headers[INTERNAL_SECRET_HEADER];
  if (!secret || typeof sent !== "string") return false;
  const [a, b] = [Buffer.from(sent), Buffer.from(secret)];
  return a.length === b.length && timingSafeEqual(a, b);
}

function forwardedClient(req: Request, secret: string | undefined): string | null {
  const ip = req.headers[CLIENT_IP_HEADER];
  if (typeof ip !== "string" || isIP(ip) === 0) return null;
  return isInternal(req, secret) ? ip : null;
}

const requestOf = (ctx: ExecutionContext) => ctx.switchToHttp().getRequest<Request>();

/**
 * Off in tests, whose e2e files send hundreds of requests from one IP;
 * rate-limit.e2e-spec.ts turns it back on.
 */
export const RATE_LIMITS_ENABLED = Symbol("RATE_LIMITS_ENABLED");

@Module({
  providers: [
    RedisThrottlerStorage,
    {
      provide: RATE_LIMITS_ENABLED,
      inject: [AppConfig],
      useFactory: (config: AppConfig) => config.env.NODE_ENV !== "test",
    },
  ],
  exports: [RedisThrottlerStorage, RATE_LIMITS_ENABLED],
})
export class RateLimitStorageModule {}

/**
 * Per client IP and route tier, counted in Redis. One throttler named `default`, so the
 * headers are the standard ones whatever the tier. The web server's cached reads aren't
 * limited: they'd all count against a few Vercel IPs.
 */
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      imports: [RateLimitStorageModule],
      inject: [AppConfig, RedisThrottlerStorage, RATE_LIMITS_ENABLED],
      useFactory: (config: AppConfig, storage: RedisThrottlerStorage, enabled: boolean) => ({
        storage,
        throttlers: [
          {
            name: "default",
            limit: (ctx) => RATE_LIMIT_TIERS[tierOf(ctx) ?? "default"].limit,
            ttl: (ctx) => RATE_LIMIT_TIERS[tierOf(ctx) ?? "default"].ttlMs,
          },
        ],
        skipIf: (ctx) => {
          if (!enabled || ctx.getType() !== "http" || tierOf(ctx) === null) return true;
          const req = requestOf(ctx);
          const secret = config.env.INTERNAL_API_SECRET;
          return isInternal(req, secret) && forwardedClient(req, secret) === null;
        },
        getTracker: (raw) => {
          const req = raw as Request;
          return forwardedClient(req, config.env.INTERNAL_API_SECRET) ?? req.ip ?? "unknown";
        },
        errorMessage: "Too many requests, please wait a moment and try again",
      }),
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule implements OnModuleInit {
  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly config: AppConfig,
  ) {}

  /** So `req.ip` is the client, not the proxy. */
  onModuleInit(): void {
    const instance = this.adapterHost.httpAdapter?.getInstance<
      { set?: (key: string, value: unknown) => void } | undefined
    >();
    instance?.set?.("trust proxy", this.config.env.TRUST_PROXY_HOPS);
  }
}
